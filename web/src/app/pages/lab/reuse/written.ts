import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';

/**
 * Two everyday situations in the user's own words (2026-12-10), given as meaning only: the ones the second
 * reuse milestone's rules were written with. The third, kept apart, is in sink.ts.
 */
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const possible = (id: string, say: Statement['say'], basis = 'what this reading would mean'): Statement => ({ id, say, commitment: 'possible', basis });
const NOTE = { heading: 'What happened', note: 'These are possibilities, not information.' };

export const BICYCLE: Meaning = {
  id: 'meaning.bicycle',
  name: 'Home · The bicycle by the garden gate.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'bicycle',
    elements: [el('bike', 'object'), el('gate', 'place')],
    statements: [
      { id: 'r1', say: { p: 'located-in', what: 'bike', place: 'gate' }, commitment: 'reported', phases: ['left', 'returned'], basis: '“parked beside the garden gate”' },
      { id: 'r2', say: { p: 'form', what: 'bike', feature: 'lying' }, commitment: 'reported', phases: ['returned'], basis: '“When I returned, it was lying on its side”' },
      { id: 'q1', say: { p: 'question', about: 'r2', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['wind', 'bumped', 'stand'], origin: 'content' }, commitment: 'possible', basis: 'the writer’s own' },
    ],
    time: { phases: ['left', 'returned'] },
    facets: {},
  },
  looks: { bike: 'bicycle', gate: 'gate' },
  first: 'wind',
  readings: {
    wind: {
      elements: [el('gust', 'process')],
      looks: { gust: 'wind' },
      statements: [possible('w1', { p: 'form', what: 'gust', feature: 'strong' }), possible('w2', { p: 'causes', cause: 'gust', effect: 'r2' })],
    },
    bumped: {
      elements: [el('someone', 'presence')],
      statements: [possible('b1', { p: 'contact', a: 'someone', b: 'bike' }, '“bumped into it”; that it was an accident isn’t something the contract can say')],
    },
    stand: {
      elements: [el('kickstand', 'object')],
      looks: { kickstand: 'kickstand' },
      statements: [possible('k1', { p: 'part-of', part: 'kickstand', whole: 'bike' }), possible('k2', { p: 'form', what: 'kickstand', feature: 'slipped' })],
    },
  },
  words: {
    ...NOTE,
    observed: 'I left my bicycle parked beside the garden gate. When I returned, it was lying on its side.',
    wind: 'Strong wind knocked it over.',
    bumped: 'Someone accidentally bumped into it.',
    stand: 'Its kickstand slipped.',
    'el.bike': 'bicycle',
    'el.gate': 'garden gate',
    'el.gust': 'wind',
    'el.someone': 'someone',
    'el.kickstand': 'kickstand',
    'ft.lying': 'on its side',
    'ft.strong': 'strong',
    'ft.slipped': 'slipped',
  },
};

export const ICE: Meaning = {
  id: 'meaning.ice',
  name: 'Home · The ice cubes on the counter.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'ice',
    elements: [el('cubes', 'object', { count: 'several' }), el('bowl', 'object'), el('counter', 'place')],
    statements: [
      { id: 'r1', say: { p: 'located-in', what: 'cubes', place: 'bowl' }, commitment: 'reported', basis: '“a bowl of ice cubes”' },
      { id: 'r2', say: { p: 'located-in', what: 'bowl', place: 'counter' }, commitment: 'reported', basis: '“on the kitchen counter”' },
      { id: 'r3', say: { p: 'form', what: 'cubes', feature: 'melted' }, commitment: 'reported', phases: ['returned'], basis: '“When I returned, the ice had completely melted”' },
      { id: 'q1', say: { p: 'question', about: 'r3', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['sunlight', 'warm', 'near'], origin: 'content' }, commitment: 'possible', basis: 'the writer’s own' },
    ],
    time: { phases: ['left', 'returned'] },
    facets: {},
  },
  looks: { cubes: 'cube', bowl: 'bowl', counter: 'counter' },
  first: 'sunlight',
  readings: {
    sunlight: {
      elements: [el('sun', 'quality'), el('window', 'object')],
      looks: { sun: 'light', window: 'window' },
      statements: [possible('s1', { p: 'flows', what: 'sun', from: 'window', to: 'bowl' })],
    },
    warm: {
      elements: [el('kitchen', 'place')],
      looks: { kitchen: 'room' },
      statements: [possible('m1', { p: 'located-in', what: 'bowl', place: 'kitchen' }), possible('m2', { p: 'form', what: 'kitchen', feature: 'warm' }, '“unusually warm”')],
    },
    near: {
      elements: [el('oven', 'object')],
      looks: { oven: 'oven' },
      statements: [possible('o1', { p: 'located-in', what: 'bowl', place: 'oven' }, '“too close to the oven”: the contract has no word for close, so this says only that it was by it')],
    },
  },
  words: {
    ...NOTE,
    observed: 'I placed a bowl of ice cubes on the kitchen counter. When I returned, the ice had completely melted.',
    sunlight: 'Sunlight was shining through the window.',
    warm: 'The room was unusually warm.',
    near: 'The bowl was too close to the oven.',
    'el.cubes': 'ice cubes',
    'el.bowl': 'bowl',
    'el.counter': 'kitchen counter',
    'el.sun': 'sunlight',
    'el.window': 'window',
    'el.kitchen': 'room',
    'el.oven': 'oven',
    'ft.melted': 'melted',
    'ft.warm': 'warm',
  },
};
