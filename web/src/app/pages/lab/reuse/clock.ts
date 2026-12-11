import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';

/**
 * The test situation of the icon trial (2026-12-11): the owner's own words, first seen after the rules were
 * frozen. Given as meaning before any icon was chosen or anything was drawn, and unchanged since.
 */
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const possible = (id: string, say: Statement['say'], basis: string): Statement => ({ id, say, commitment: 'possible', basis });

export const CLOCK: Meaning = {
  id: 'meaning.clock',
  name: 'Home · The clock that still showed 3:20.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'clock',
    elements: [el('clock', 'object'), el('kitchen', 'place'), el('look-1', 'process'), el('look-2', 'process')],
    statements: [
      { id: 'r1', say: { p: 'located-in', what: 'clock', place: 'kitchen' }, commitment: 'reported', basis: '“the clock in my kitchen”' },
      { id: 'r2', say: { p: 'precedes', a: 'look-1', b: 'look-2' }, commitment: 'reported', basis: '“I looked … twice, an hour apart”' },
      { id: 'r3', say: { p: 'form', what: 'clock', feature: 'same-time' }, commitment: 'reported', basis: '“it still showed 3:20”' },
      { id: 'q1', say: { p: 'question', about: 'r3', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['battery-out', 'hands-stuck', 'broken'], origin: 'content' }, commitment: 'possible', basis: 'the writer’s own' },
    ],
    time: { phases: ['now'] },
    facets: {},
  },
  looks: { clock: 'clock', kitchen: 'kitchen' },
  first: 'battery-out',
  readings: {
    'battery-out': {
      elements: [el('battery', 'object')],
      looks: { battery: 'battery' },
      statements: [possible('b1', { p: 'part-of', part: 'battery', whole: 'clock' }, '“its battery”'), possible('b2', { p: 'form', what: 'battery', feature: 'run-out' }, '“had run out”')],
    },
    'hands-stuck': {
      elements: [el('hands', 'object', { count: 2 })],
      looks: { hands: 'hands' },
      statements: [possible('h1', { p: 'part-of', part: 'hands', whole: 'clock' }, '“its hands”'), possible('h2', { p: 'form', what: 'hands', feature: 'stuck' }, '“were stuck”')],
    },
    broken: {
      elements: [el('mechanism', 'object')],
      looks: { mechanism: 'mechanism' },
      statements: [possible('m1', { p: 'part-of', part: 'mechanism', whole: 'clock' }, '“its internal mechanism”'), possible('m2', { p: 'form', what: 'mechanism', feature: 'broken' }, '“had broken”')],
    },
  },
  words: {
    heading: 'What happened',
    observed: 'I looked at the clock in my kitchen twice, an hour apart, and it still showed 3:20.',
    note: 'These are possibilities, not information.',
    'battery-out': 'Its battery had run out.',
    'hands-stuck': 'Its hands were stuck.',
    broken: 'Its internal mechanism had broken.',
    'el.clock': 'clock',
    'el.kitchen': 'kitchen',
    'el.look-1': 'first look',
    'el.look-2': 'an hour later',
    'el.battery': 'battery',
    'el.hands': 'hands',
    'el.mechanism': 'mechanism',
    'ft.same-time': 'still 3:20',
    'ft.run-out': 'run out',
    'ft.stuck': 'stuck',
    'ft.broken': 'broken',
  },
};
