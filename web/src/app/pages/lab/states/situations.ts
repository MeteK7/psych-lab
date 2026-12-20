import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';
import { BICYCLE, ICE } from '../reuse/written';
import { CLOCK as TRIAL_CLOCK } from '../reuse/clock';
import { SINK as TRIAL_SINK } from '../reuse/sink';
import type { Situation } from './compose';

/**
 * The four situations the ways of being were built with (2026-12-11): the clock, and three unlike it, so that
 * none of the ways is the clock's alone. They can't show that the ways reach other situations: the owner's
 * four unseen ones are for that.
 */
const reported = (id: string, say: Statement['say'], basis: string, phases?: string[]): Statement => ({ id, say, commitment: 'reported', basis, ...(phases ? { phases } : {}) });
const possible = (id: string, say: Statement['say']): Statement => ({ id, say, commitment: 'possible', basis: 'what this reading would mean' });
const opposite = 'the opposite, for the words-hidden test';

/** The trial's clock, with its two looks as two moments. */
const CLOCK: Meaning = {
  ...TRIAL_CLOCK,
  rep: {
    ...TRIAL_CLOCK.rep,
    elements: TRIAL_CLOCK.rep.elements.filter((e: RepElement) => e.kind !== 'process'),
    statements: [
      TRIAL_CLOCK.rep.statements[0],
      reported('r3', { p: 'form', what: 'clock', feature: 'reads-3:20' }, '“twice, an hour apart, and it still showed 3:20”', ['look-1', 'look-2']),
      ...TRIAL_CLOCK.rep.statements.filter((s) => ['q1', 'a1'].includes(s.id)),
    ],
    time: { phases: ['look-1', 'look-2'] },
  },
  words: { ...TRIAL_CLOCK.words, 'at.look-1': 'first look', 'at.look-2': 'an hour later' },
};

/** Where the ice was is said of both times, so it has two moments even when it isn't said to have melted. */
const TWICE: Meaning = { ...ICE, rep: { ...ICE.rep, statements: ICE.rep.statements.map((s) => (s.id === 'r1' ? { ...s, phases: ['left', 'returned'] } : s)) }, words: { ...ICE.words, 'at.left': 'when I left', 'at.returned': 'when I returned' } };

export const BUILT_WITH: readonly Situation[] = [
  {
    id: 'clock',
    name: CLOCK.name,
    meaning: CLOCK,
    how: {
      'reads-3:20': { shows: '3:20' },
      'reads-4:20': { shows: '4:20' },
      'run-out': { level: 0 },
      charged: { level: 1 },
      stuck: { place: { held: true } },
      moving: { place: { going: true } },
      broken: { apart: 1 },
    },
    test: {
      r3: { says: 'An hour later, it still showed 3:20.', instead: [reported('r3', { p: 'form', what: 'clock', feature: 'reads-3:20' }, opposite, ['look-1']), reported('r3x', { p: 'form', what: 'clock', feature: 'reads-4:20' }, opposite, ['look-2'])] },
      b2: { says: 'Its battery had run out.', instead: [possible('b2', { p: 'form', what: 'battery', feature: 'charged' })] },
      h2: { says: 'Its hands were stuck.', instead: [possible('h2', { p: 'form', what: 'hands', feature: 'moving' })] },
      m2: { says: 'Its internal mechanism had broken.', instead: [] },
    },
  },
  {
    id: 'bicycle',
    name: BICYCLE.name,
    meaning: { ...BICYCLE, words: { ...BICYCLE.words, 'at.left': 'when I left', 'at.returned': 'when I returned' } },
    how: { slipped: { place: { at: 0.7, from: 0 } } },
    test: {
      r2: { says: 'When I returned, it was lying on its side.', instead: [] },
      k2: { says: 'Its kickstand slipped.', instead: [] },
    },
  },
  {
    id: 'ice',
    name: ICE.name,
    meaning: TWICE,
    how: {},
    test: {
      r3: { says: 'When I returned, the ice had completely melted.', instead: [] },
      m2: { says: 'The room was unusually warm.', instead: [] },
    },
  },
  {
    id: 'sink',
    name: TRIAL_SINK.name,
    meaning: { ...TRIAL_SINK, words: Object.fromEntries(Object.entries(TRIAL_SINK.words).filter(([k]) => k !== 'el.connection' && k !== 'ft.loose')), readings: { ...TRIAL_SINK.readings, loose: { ...TRIAL_SINK.readings['loose'], looks: { ...TRIAL_SINK.readings['loose'].looks, connection: 'pipe' } } } },
    how: { loose: { apart: 0.7 } },
    test: { c2: { says: 'The faucet connection was loose.', instead: [] } },
  },
];
