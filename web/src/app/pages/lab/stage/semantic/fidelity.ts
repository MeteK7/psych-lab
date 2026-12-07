import type { SceneElement, Statement } from '../../../../shared/visual';
import { ESTABLISHED, kit } from '../../../../shared/visual';
import type { Box } from '../../../../scenes/objects';
import { ART_USED } from '../../../../scenes/objects';
import type { Meaning } from './depict';
import { depictObserved, depictReading, drawable } from './depict';

/**
 * Visual Lab, Milestone B (2026-12-01): semantic fidelity, checked on the scenes themselves, not on
 * the meaning's structure. A scene can be valid and still say what wasn't said; these checks look for
 * that, wherever it can be seen from the drawing's own record (every element cites what it draws):
 *
 * - what happened cites only what the source holds (reported, implied): never a possibility, an
 *   inference or an open question;
 * - a reading cites only its own statements: never what happened, never another reading's;
 * - nothing anywhere cites an inferred statement, or one an interpreter alone may propose;
 * - every element cites something (a statement, or the reading it stands in);
 * - prepared artwork brings nothing the statements don't support (a bag no one carries).
 *
 * What it can't see: whether a rule draws a statement *well*. That is the visual review's.
 */
export interface FidelityIssue {
  where: string;
  issue: string;
}

const citesOf = (e: SceneElement): string[] => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : []);

/** What each prepared figure used while `draw` ran brought, and whether the statements support it. */
function artIssues(where: string, draw: () => SceneElement[], ss: readonly Statement[], looks: Readonly<Record<string, string>>): FidelityIssue[] {
  ART_USED.length = 0;
  draw();
  const look = (id: string) => looks[id] ?? '';
  const supported = new Set<string>();
  for (const s of ss.filter(drawable)) {
    const a = s.say as unknown as Record<string, string>;
    if (s.say.p === 'located-in' && ['desk', 'seat'].includes(look(a['place']))) supported.add('seat');
    if (s.say.p === 'holds' && look(a['what']) === 'handheld') supported.add('handheld');
    if ((s.say.p === 'holds' && look(a['what']) === 'bag') || (s.say.p === 'located-in' && look(a['what']) === 'bag')) supported.add('bag');
  }
  return ART_USED.flatMap((u) => u.brings.filter((x) => !supported.has(x)).map((x) => ({ where, issue: `${u.id}: prepared art brings a ${x} the statements don't support` })));
}

export function fidelity(m: Meaning, observedBox: Box, readingBox: Box): FidelityIssue[] {
  const out: FidelityIssue[] = [];
  const established = new Set(m.rep.statements.filter((s) => ESTABLISHED.includes(s.commitment)).map((s) => s.id));
  const never = new Set([...m.rep.statements, ...Object.values(m.readings).flatMap((r) => r.statements)].filter((s) => !drawable(s)).map((s) => s.id));

  const observed = depictObserved(m, observedBox);
  for (const e of observed) {
    const cites = citesOf(e);
    if (!cites.length) out.push({ where: 'what happened', issue: `${e.id} cites nothing` });
    for (const c of cites) if (c !== 'observed' && !established.has(c)) out.push({ where: 'what happened', issue: `${e.id} cites ${c}, which the source doesn't hold (${never.has(c) ? 'never drawn' : 'not reported or implied'})` });
  }
  out.push(...artIssues('what happened', () => depictObserved(m, observedBox), m.rep.statements.filter((s) => established.has(s.id)), m.looks));

  for (const [id, r] of Object.entries(m.readings)) {
    const own = new Set([id, ...r.statements.map((s) => s.id)]);
    for (const e of depictReading(m, id, readingBox)) {
      const cites = citesOf(e);
      if (!cites.length) out.push({ where: id, issue: `${e.id} cites nothing` });
      for (const c of cites) if (!own.has(c) || never.has(c)) out.push({ where: id, issue: `${e.id} cites ${c}, which isn't this reading's own drawable statement` });
    }
    out.push(...artIssues(id, () => depictReading(m, id, readingBox), r.statements, { ...m.looks, ...r.looks }));
  }
  return out;
}
