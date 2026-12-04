import type { CandidateAccount, CandidateStatement } from '../../interpret/account';
import { CANDIDATE_SCHEMA, TRACK_A_MARKER } from '../../interpret/account';
import type { FormsReply } from '../../interpret/forms';
import { FORMS_SCHEMA } from '../../interpret/forms';
import { EVAL_FIXTURES } from '../../interpret/eval-fixtures';
import liveB1 from '../../interpret/live/live-b1.json';
import { FREE_TEXT_FIXTURES } from '../../interpret/free-text-fixtures';
import { interpret } from '../../interpret/pipeline';
import { schemaProblems } from '../../interpret/schema-check';
import type { Scenario } from '../scenarios';
import { freeTextScenario } from './from-text';

/**
 * Visual Lab, Milestone B (2026-12-01): free text through the whole pipeline, offline. Each scenario
 * keeps its interpretation, so the page can show every step (the account and its computed categories,
 * the forms and what grounding removed, the mapper's gaps, the readings and who offers them).
 *
 * Two sources, both without a model: the twelve development-set situations with the replies written
 * as fixtures, and a text a developer enters with the two replies pasted in (from a fixture, or, once a
 * live run is approved, from a saved run record). A live request from here is not possible.
 */
export function freeTextScenarios(): Scenario[] {
  return FREE_TEXT_FIXTURES.map((fx) => {
    const i = interpret(fx.candidate, fx.forms);
    return { ...freeTextScenario(i.grounded), interpreted: i, source: 'fixture' as const };
  });
}

/**
 * The generalization cases (written after the rules were frozen, kept apart from the fixtures above),
 * listed separately so they are never mistaken for the cases the rules were built on.
 */
export function evalScenarios(): Scenario[] {
  return EVAL_FIXTURES.map((fx) => {
    const i = interpret(fx.candidate, fx.forms);
    const s = freeTextScenario(i.grounded);
    return { ...s, id: `eval.${fx.candidate.textId}`, name: `Evaluation · ${s.name}`, interpreted: i, source: 'fixture' as const };
  });
}

/**
 * The first live run (live-b1, 2026-12-02, gemini-3.8-flash under the approval interpret-live-b1): the
 * model's own replies for D006–D017, through the same validator, grounding, mapper and generator as
 * the fixtures. Listed apart from them, so the two can be compared text by text.
 */
export function liveScenarios(): Scenario[] {
  return (liveB1.records as unknown as { candidate: CandidateAccount; forms: FormsReply }[]).map((r) => {
    const i = interpret(r.candidate, r.forms);
    const s = freeTextScenario(i.grounded);
    return { ...s, id: `live.${r.candidate.textId}`, name: `Live (gemini-3.8-flash) · ${s.name}`, interpreted: i, source: 'fixture' as const };
  });
}

/**
 * A text entered in the Lab, with its two replies pasted in as JSON (`{ "candidate": { "statements",
 * "decline" }, "forms": { … } }`), each held to its schema first: the scenario, or what is wrong.
 */
export function enteredScenario(text: string, json: string): { scenario?: Scenario; problems: string[] } {
  let value: { candidate?: { statements?: CandidateStatement[]; decline?: CandidateAccount['decline'] }; forms?: FormsReply; marker?: string; text?: string };
  try {
    value = JSON.parse(json);
  } catch {
    return { problems: ['The replies are not JSON.'] };
  }
  // A saved run record (runs/<round>/D….json, with the forms stage): its own text, account and provenance.
  const record = value as { marker?: string; text?: string; candidate?: CandidateAccount; forms?: FormsReply };
  if (record.marker === TRACK_A_MARKER && record.candidate?.provenance && record.forms) {
    const problems = schemaProblems(record.forms, FORMS_SCHEMA, '$.forms');
    if (problems.length) return { problems };
    const i = interpret(record.candidate, record.forms);
    return { scenario: { ...freeTextScenario(i.grounded), id: `record.${record.candidate.textId}.${Date.now()}`, name: `Run record · ${record.candidate.text}`, interpreted: i, source: 'entered' }, problems: [] };
  }
  const t = text.trim();
  if (!t) return { problems: ['Enter a text first.'] };
  const problems = [...schemaProblems(value.candidate, CANDIDATE_SCHEMA, '$.candidate'), ...schemaProblems(value.forms, FORMS_SCHEMA, '$.forms')];
  if (problems.length) return { problems };
  const candidate: CandidateAccount = {
    v: 1,
    textId: 'X001',
    text: t,
    statements: value.candidate!.statements!,
    decline: value.candidate!.decline!,
    provenance: { marker: TRACK_A_MARKER, author: 'fixture', date: new Date().toISOString().slice(0, 10) },
  };
  const i = interpret(candidate, value.forms!);
  return { scenario: { ...freeTextScenario(i.grounded), id: `entered.${Date.now()}`, name: `Entered · ${t}`, interpreted: i, source: 'entered' }, problems: [] };
}

/** An example of the replies the entry form takes: the first fixture's, to start from. */
export function exampleReplies(): string {
  const fx = FREE_TEXT_FIXTURES[0];
  return JSON.stringify({ candidate: { statements: fx.candidate.statements, decline: fx.candidate.decline }, forms: fx.forms }, null, 1);
}
