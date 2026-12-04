import type { Scenario } from '../scenarios';
import { CANNOT_DRAW, Meaning, depictObserved, depictReading, nameKey } from './depict';

/**
 * Visual Lab (2026-12-01): a meaning as a scenario for the stage. What happened and every reading
 * are drawn by the generator (depict.ts) from the meaning alone; the stage composes them as it
 * composes the hand-made ones (one possibility at a time, rising in, the observed side unchanged).
 */
export function generatedScenario(m: Meaning): Scenario {
  const options = (m.rep.statements.find((s) => s.say.p === 'alternatives')?.say as { options?: readonly string[] } | undefined)?.options ?? Object.keys(m.readings);
  return {
    id: m.id,
    name: `${m.name} (generated from meaning)`,
    first: m.first,
    spec: {
      id: `lab.stage.${m.id}`,
      theme: m.theme,
      observed: { heading: 'heading', caption: 'observed', draw: (b) => depictObserved(m, b) },
      possibilities: options.filter((o) => m.readings[o]).map((id) => ({ id, caption: id, draw: (b) => depictReading(m, id, b) })),
      note: 'note',
    },
    // Stand-ins are named by their element: the meaning's words when it gives them, else its id in plain words.
    words: { ...Object.fromEntries([...m.rep.elements, ...Object.values(m.readings).flatMap((r) => r.elements)].map((e) => [nameKey(e.id), e.id.replace(/_/g, ' ')])), [CANNOT_DRAW]: 'No picture for this yet: what isn’t drawn is listed under the stage.', ...m.words },
    meaning: m,
  };
}
