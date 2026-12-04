import { CS_NOT_ENOUGH } from '../../../../content';
import type { Composed, Statement } from '../../../shared/visual';
import { InPlaceView, composeInPlace } from '../stage/in-place';
import { Scenario } from '../stage/scenarios';
import type { Meaning, Reading } from '../stage/semantic/depict';
import { generatedScenario } from '../stage/semantic/generated';
import { composeStage } from '../stage/stage';

/**
 * Visual Lab, CS3 Stage 1a (2026-12-03): what the CS3 Lab page shows at each point of Steps 2–5, as
 * plain functions of what has been picked and rated on the page. Nothing here is saved or sent: the
 * page holds its answers in signals and forgets them on leaving.
 */

/** A pick on the page: a reading's id, or text the viewer wrote (only ever kept on the page). */
export interface LabPick {
  id: string;
  text: string;
}

export type LabStep = 2 | 3 | 4 | 5;
export type Direction = 'in-place' | 'side-by-side';

/** What the viewer has done on the page so far. */
export interface LabState {
  step: LabStep;
  first: LabPick | null;
  /** The reading looked at in Step 3 (never the same thing as a tick). */
  looked: string | null;
  /** The viewer's own added reading (Step 3's "Add"). */
  own: LabPick | null;
  find: string | null;
  /** The Step 5 rating: the closing frame waits for it. */
  after: number | null;
}

const optionsOf = (s: Statement): string[] => [...((s.say as { options?: readonly string[] }).options ?? [])];

/** The ids the page uses for the viewer's own readings, drawn open like "something else". */
export const OWN_FIRST = 'own_first';
export const OWN_ADDED = 'own_added';
const OPEN = 'unnamed';

/**
 * DRAFT, for the content review: what the picture calls a reading the viewer wrote. Their own words never
 * go into the picture (a visual request carries no typed text; shared/visual/visual.ts): the page's own
 * button carries them.
 */
export const OWN_CAPTION = 'Your own explanation';

/**
 * The meaning with the viewer's own readings added: each is an open figure, as "something I haven't
 * thought of" is, named only "Your own explanation". Nothing is said about them, so nothing more is drawn.
 */
export function withOwnReadings(m: Meaning, own: readonly LabPick[]): Meaning {
  if (!own.length) return m;
  const open = m.readings[OPEN];
  const readings = { ...m.readings };
  for (const o of own) readings[o.id] = { elements: open?.elements ?? [], statements: [], origin: 'content' };
  const statements = m.rep.statements.map((s) =>
    s.say.p === 'alternatives' ? ({ ...s, say: { ...s.say, options: [...optionsOf(s).filter((x) => x !== OPEN), ...own.map((o) => o.id), OPEN] } } as Statement) : s,
  );
  return { ...m, rep: { ...m.rep, statements }, readings, words: { ...m.words, ...Object.fromEntries(own.map((o) => [o.id, OWN_CAPTION])) } };
}

/** The viewer's own readings, as readings of the meaning. */
export function ownReadings(s: Pick<LabState, 'first' | 'own'>): LabPick[] {
  return [...(s.first?.id === 'own' ? [{ id: OWN_FIRST, text: s.first.text }] : []), ...(s.own ? [{ id: OWN_ADDED, text: s.own.text }] : [])];
}

/** Every reading that can be looked at, in CS3's order, the viewer's own after it and the open one last. */
export function explorable(m: Meaning): string[] {
  const alternatives = m.rep.statements.find((s) => s.say.p === 'alternatives');
  const options = alternatives ? optionsOf(alternatives) : Object.keys(m.readings);
  return options.filter((id) => m.readings[id]);
}

/** The reading id of the viewer's first reading. */
export function firstId(s: Pick<LabState, 'first'>): string | null {
  return s.first ? (s.first.id === 'own' ? OWN_FIRST : s.first.id) : null;
}

/** What the in-place scene shows now; null where no picture belongs (Step 5 before its rating). */
export function inPlaceView(s: LabState, shown: readonly string[], steps: Readonly<Record<string, Reading>>): InPlaceView | null {
  switch (s.step) {
    case 2:
      return { phase: 'event', shown, focus: null };
    case 3:
      return { phase: 'explore', shown, focus: s.looked && shown.includes(s.looked) ? s.looked : null };
    case 4:
      return { phase: 'step', shown, focus: null, step: s.find && steps[s.find] ? { id: `step-${s.find}`, reading: steps[s.find] } : undefined };
    case 5:
      return s.after === null ? null : { phase: 'close', shown, focus: null };
  }
}

/**
 * The text alternative for each state. DRAFT wording, for the project owner's review: it says what
 * the picture shows, in the same order a sighted viewer would meet it.
 */
export function altText(m: Meaning, view: InPlaceView): string {
  const c = CS_NOT_ENOUGH;
  const event = `What happened, in the middle: ${m.words['observed']} ${m.words['alt.event'] ?? ''}`.trim();
  const marks = `One equal mark for each of ${view.shown.length} possible explanations.`;
  switch (view.phase) {
    case 'event':
      return `${event} Around it, a closed space for what isn’t known.`;
    case 'explore':
      return view.focus
        ? `${event} Around it, one possible explanation, drawn dashed: “${m.words[view.focus]}”. ${marks} ${m.words['note']}`
        : `${event} Around it, a closed space for what isn’t known. ${marks} ${m.words['note']}`;
    case 'step': {
      const id = view.step?.id.replace(/^step-/, '');
      const label = c.find.options.find((o) => o.id === id)?.label;
      if (!label) return `${event} ${marks}`;
      return id === 'leave'
        ? `${event} You leave it: nothing is added, and every explanation is still only possible. ${marks}`
        : `${event} At your side, your own next step: “${label}”. Nothing else changes: every explanation is still only possible. ${marks}`;
    }
    case 'close':
      return `${event} The scene, quiet. ${marks}`;
  }
}

/** The picture for a state, in either direction; null where none belongs. */
export function figureFor(m: Meaning, s: LabState, direction: Direction, steps: Readonly<Record<string, Reading>>): Composed | null {
  const shown = explorable(m);
  const view = inPlaceView(s, shown, steps);
  if (!view) return null;
  if (direction === 'in-place') return composeInPlace(m, view, altText(m, view));
  // The baseline knows no steps: what happened on the left, and in Step 3 one possibility at a time
  // on the right; elsewhere its right side stays empty.
  const scenario: Scenario = generatedScenario(m);
  const focus = view.phase === 'explore' ? view.focus : null;
  // DRAFT wording: what the baseline shows, which isn't what the in-place scene shows.
  const alt = `Left: what happened, as the existing stage draws it: ${m.words['observed']} Right: ${focus ? `one possible explanation, in a dashed frame: “${m.words[focus]}”.` : 'an empty dashed frame for possible explanations.'} ${m.words['note']}`;
  return composeStage(scenario.spec, { shown: view.phase === 'event' ? [] : shown, focus }, scenario.words, alt);
}
