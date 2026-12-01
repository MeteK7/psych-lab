import type { Grounded } from '../../interpret/forms';
import type { Scenario } from '../scenarios';
import { CANNOT_DRAW, Meaning, Reading, depictObserved, depictReading, featureKey, nameKey } from './depict';

/**
 * Visual Lab, Milestone B (2026-12-01): an interpreted text as a meaning the generator draws. The
 * interpretation has been validated (categories computed, only lowered), grounded (elements named in
 * the text, forms keeping to their statements) and mapped by the existing mapper; this only arranges it
 * for the stage:
 * - what happened is the mapped representation: drawn from its reported and implied statements, its
 *   inferred ones listed and never drawn, its questions left open;
 * - the text's own options, and the AI's suggestions, are readings, each with its origin; the AI's
 *   are shown under their own note and never as the text's;
 * - one more reading is always there, left open: nothing more is known.
 */
export const OPEN = 'open';

export function meaningOf(g: Grounded): Meaning {
  const readings: Record<string, Reading> = {};
  const words: Record<string, string> = {
    heading: 'What the text says',
    observed: g.text,
    note: 'These are possibilities, not information.',
    'note-ai': 'Suggested by the AI, not in the text: a possibility, not information.',
    [OPEN]: 'Something else, not yet thought of',
    [CANNOT_DRAW]: 'No picture for this yet: what isn’t drawn is listed under the stage.',
  };
  // Names for stand-ins, in the text's words; and each feature's word.
  for (const [id, words0] of Object.entries(g.names)) words[nameKey(id)] = words0;
  const forms = [...g.mapping.representation.statements, ...g.readings.flatMap((r) => r.statements)].filter((s) => s.say.p === 'form');
  for (const s of forms) {
    const feature = (s.say as { feature: string }).feature;
    words[featureKey(feature)] = feature;
  }
  for (const r of g.readings) {
    if (!r.statements.length) continue;
    readings[r.id] = { elements: r.elements, statements: r.statements, looks: r.looks, origin: r.origin };
    words[r.id] = r.origin === 'ai-suggested' ? `${r.caption} (AI suggestion)` : r.caption;
  }
  readings[OPEN] = { elements: [{ id: 'anyone', kind: 'presence' }], statements: [], origin: 'content' };
  const ids = Object.keys(readings);
  const first = ids.find((id) => readings[id].origin === 'text') ?? ids.find((id) => readings[id].origin === 'ai-suggested') ?? OPEN;
  const gaps = g.mapping.gaps.length + g.refused.length;
  return { id: `free.${g.textId}`, name: g.text, theme: 'cognitive', rep: g.mapping.representation, looks: g.looks, readings, first, words, gaps };
}

/** A grounded interpretation as a stage scenario: the text's own options first, then the AI's, then the open one. */
export function freeTextScenario(g: Grounded): Scenario {
  const m = meaningOf(g);
  const order = (o: Reading['origin']) => (o === 'text' ? 0 : o === 'ai-suggested' ? 1 : 2);
  const ids = Object.keys(m.readings).sort((a, b) => order(m.readings[a].origin) - order(m.readings[b].origin));
  return {
    id: m.id,
    name: `${g.textId} · ${g.text}`,
    first: m.first,
    spec: {
      id: `lab.free.${g.textId}`,
      theme: m.theme,
      observed: { heading: 'heading', caption: 'observed', draw: (b) => depictObserved(m, b) },
      possibilities: ids.map((id) => ({ id, caption: id, draw: (b) => depictReading(m, id, b), ...(m.readings[id].origin === 'ai-suggested' ? { note: 'note-ai' } : {}) })),
      note: 'note',
    },
    words: m.words,
    meaning: m,
  };
}
