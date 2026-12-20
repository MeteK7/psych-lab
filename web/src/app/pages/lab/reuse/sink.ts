import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';

/**
 * A situation in the owner's own words (2026-12-10). It was the test of the second reuse milestone: given as
 * meaning before that milestone's rules, and drawn once with them frozen (docs/engine-reuse-2/sink.png).
 * Unchanged since, and no longer a test: the icon trial's rules were written with it.
 */
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const possible = (id: string, say: Statement['say']): Statement => ({ id, say, commitment: 'possible', basis: 'what this reading would mean' });

export const SINK: Meaning = {
  id: 'meaning.sink',
  name: 'Home · A puddle under the kitchen sink.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'sink',
    elements: [el('puddle', 'object'), el('floor', 'place'), el('sink', 'object')],
    statements: [
      { id: 'r1', say: { p: 'located-in', what: 'puddle', place: 'floor' }, commitment: 'reported', basis: '“a puddle of water on the floor”' },
      { id: 'r2', say: { p: 'above', a: 'sink', b: 'puddle' }, commitment: 'reported', basis: '“beneath the kitchen sink”' },
      { id: 'q1', say: { p: 'question', about: 'r1', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['leak', 'spill', 'loose'], origin: 'content' }, commitment: 'possible', basis: 'the writer’s own' },
    ],
    time: { phases: ['now'] },
    facets: {},
  },
  looks: { puddle: 'puddle', floor: 'floor', sink: 'sink' },
  first: 'leak',
  readings: {
    leak: {
      elements: [el('pipe', 'object'), el('water', 'object')],
      looks: { pipe: 'pipe', water: 'water' },
      statements: [possible('l1', { p: 'flows', what: 'water', from: 'pipe', to: 'puddle' })],
    },
    spill: {
      elements: [el('someone', 'presence'), el('bottle', 'object'), el('water', 'object')],
      looks: { bottle: 'bottle', water: 'water' },
      statements: [possible('s1', { p: 'holds', who: 'someone', what: 'bottle' }), possible('s2', { p: 'flows', what: 'water', from: 'bottle', to: 'floor' })],
    },
    loose: {
      elements: [el('connection', 'object'), el('faucet', 'object'), el('water', 'object')],
      looks: { connection: 'connection', faucet: 'faucet', water: 'water' },
      statements: [
        possible('c1', { p: 'part-of', part: 'connection', whole: 'faucet' }),
        possible('c2', { p: 'form', what: 'connection', feature: 'loose' }),
        possible('c3', { p: 'flows', what: 'water', from: 'connection', to: 'puddle' }),
      ],
    },
  },
  words: {
    heading: 'What happened',
    observed: 'I noticed a puddle of water on the floor beneath the kitchen sink.',
    note: 'These are possibilities, not information.',
    leak: 'A pipe was leaking.',
    spill: 'Someone had spilled a bottle of water.',
    loose: 'Water had dripped from a loose faucet connection.',
    'el.puddle': 'puddle',
    'el.floor': 'floor',
    'el.sink': 'sink',
    'el.pipe': 'pipe',
    'el.water': 'water',
    'el.someone': 'someone',
    'el.bottle': 'bottle',
    'el.connection': 'connection',
    'el.faucet': 'faucet',
    'ft.loose': 'loose',
  },
};
