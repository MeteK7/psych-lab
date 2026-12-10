import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';

/**
 * Engine Stage 2 (2026-12-10): the held-out situation. Written as meaning only, before any drawing rule
 * was added for the release scenario, and not changed since: it shows what the rules do with a
 * situation they weren't written for (docs/engine-stage-2/held-out.png). Unchanged since, and no longer
 * held out: the icon trial's rules were written with it.
 */
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const possible = (id: string, say: Statement['say']): Statement => ({ id, say, commitment: 'possible', basis: 'what this reading would mean' });

export const HELD_OUT: Meaning = {
  id: 'meaning.plant',
  name: 'Gardening · The plant on the windowsill has drooped.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'plant',
    elements: [el('plant', 'object'), el('sill', 'place')],
    statements: [
      { id: 'r1', say: { p: 'located-in', what: 'plant', place: 'sill' }, commitment: 'reported', basis: '“on the windowsill”' },
      { id: 'r2', say: { p: 'form', what: 'plant', feature: 'drooped' }, commitment: 'reported', basis: '“has drooped”' },
      { id: 'q1', say: { p: 'question', about: 'r2', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['dry', 'heat', 'roots', 'turned', 'helper', 'unnamed'], origin: 'content' }, commitment: 'possible', basis: 'the Lab’s readings' },
    ],
    time: { phases: ['now'] },
    facets: {},
  },
  looks: { plant: 'plant', sill: 'sill' },
  first: 'dry',
  readings: {
    dry: { elements: [el('water', 'object')], looks: { water: 'drop' }, statements: [possible('d1', { p: 'absent', what: 'water' })] },
    heat: {
      elements: [el('radiator', 'object'), el('warmth', 'quality')],
      looks: { radiator: 'radiator' },
      statements: [possible('h1', { p: 'above', a: 'plant', b: 'radiator' }), possible('h2', { p: 'flows', what: 'warmth', from: 'radiator', to: 'plant' })],
    },
    roots: {
      elements: [el('roots', 'object'), el('pot', 'object')],
      looks: { pot: 'pot' },
      statements: [possible('o1', { p: 'part-of', part: 'roots', whole: 'plant' }), possible('o2', { p: 'exceeds', a: 'roots', b: 'pot', aspect: 'room' })],
    },
    turned: { elements: [el('sun', 'object')], looks: { sun: 'sun' }, statements: [possible('t1', { p: 'apart', a: 'plant', b: 'sun' })] },
    helper: {
      elements: [el('neighbours', 'presence', { count: 3 }), el('waterer', 'presence')],
      statements: [possible('n1', { p: 'part-of', part: 'waterer', whole: 'neighbours' }), possible('n2', { p: 'absent', what: 'waterer' })],
    },
    unnamed: { elements: [el('anyone', 'presence')], statements: [] },
  },
  words: {
    heading: 'What happened',
    observed: 'The plant on the windowsill has drooped.',
    note: 'These are possibilities, not information.',
    dry: 'It hasn’t been watered.',
    heat: 'The radiator under it came on.',
    roots: 'Its roots have run out of room.',
    turned: 'It’s been turned away from the sun.',
    helper: 'The neighbour whose turn it was to water it is away.',
    unnamed: 'Something not yet thought of',
    'el.plant': 'plant',
    'el.sill': 'windowsill',
    'el.water': 'water',
    'el.radiator': 'radiator',
    'el.warmth': 'warmth',
    'el.roots': 'roots',
    'el.pot': 'pot',
    'el.sun': 'sun',
    'el.neighbours': 'neighbours',
  },
};
