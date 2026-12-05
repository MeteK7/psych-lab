import { ReportCheck, drawnKeys, readReport } from '../../../shared/visual/representation/testing/shown';
import { unseenDirections } from './figures';
import { isRefusal } from './idioms/registry';

/**
 * STUDY CODE (2026-11-30): the engine's base patterns report what they draw over time, and each
 * report is read back from the rendered frames. The one hand-written input is the depiction map below:
 * which elements depict each statement (docs/interpretation-dev/README.md lists it for review). Every
 * other value is read from the frames:
 * - a reported statement's phases must be exactly the phases its marks are drawn in;
 * - `pending` statements stay unreported: their marks stay drawn after their phases, and whether that
 *   is the event still holding or a trace of it waits for the decision on `flows`. Flagged, not decided;
 * - under-display (drawn in fewer phases than stated) is logged here, never refused.
 */
const MAPS: Record<string, ReportCheck> = {
  'U1 kinetic': {
    reported: { ab1: ['ramp'], s2: ['meeting'], q1: ['box-range'], f1: ['ball'], f2: ['box'], f3: ['ramp'] },
    pending: { s1: ['mover-trace'], s3: ['box-range'] },
  },
  'U1 field': {
    reported: { ab1: ['lanes'], q1: ['open-lanes'] },
    pending: { s1: ['lanes'], s2: ['disturbance'], s3: ['moved-lanes'] },
  },
  'U2 kinetic': { reported: { s1: ['room', 'place-label'], s2: ['felt'], s3: ['possible-1', 'possible-2'], s4: ['possible-1', 'possible-2'] } },
  'U3 kinetic': {
    reported: { e4: ['hills'], e6: ['course-open'] },
    pending: { e1: ['river'], e2: ['sand-1', 'sand-2', 'sand-3'], e3: ['stones-1', 'stones-2', 'stones-3'] },
  },
  'U4 kinetic': {
    reported: {
      p1: ['count', 'whole-label'],
      p2: ['count', 'whole-label'],
      p3: ['phase1-base', 'phase1-place-label'],
      p4: ['phase1-filling', 'phase1@tonal'],
      p5: ['phase2-base', 'phase2-place-label'],
      p6: ['depends'],
      p7: ['sales-3', 'sales-4', 'group-label'],
      p8: ['open'],
    },
  },
  'U5 kinetic': { reported: { s1: ['checkout', 'place-label'], s2: ['s2-place', 's2-place-label'], s4: ['felt'], s6: ['s6-open'] } },
  'U6 kinetic': { reported: { s3: ['s3-whole', 's3-whole-label'], s4: ['s4-line'], s6: ['crack'], s7: ['s7-open'] }, pending: { s2: ['mover-trace'] } },
  'U6 field': { reported: { s3: ['s3-whole', 's3-whole-label'], s4: ['s4-lanes'], s7: ['s7-open'] }, pending: { s2: ['lanes'] } },
  'U7 kinetic': { reported: { s1: [], s2: ['depends'], s3: ['s3-held', 's3-boundary'], s4: ['s4-open'], s5: ['possible-1', 'possible-2'] } },
};

/** Read from the frames, pinned so a change shows: marks that may be traces, and under-display. */
const READ: Record<string, { traces: Record<string, string[]>; under: Record<string, string[]> }> = {
  'U1 kinetic': { traces: { s1: ['hit', 'slide'] }, under: { q1: ['roll', 'hit'] } },
  'U1 field': { traces: { s1: ['hit', 'slide'], s2: ['slide'] }, under: { q1: ['roll', 'hit'] } },
  'U2 kinetic': { traces: {}, under: {} },
  'U3 kinetic': { traces: { e1: ['years-on'], e2: ['years-on'], e3: ['years-on'] }, under: {} },
  'U4 kinetic': { traces: {}, under: {} },
  'U5 kinetic': { traces: {}, under: {} },
  'U6 kinetic': { traces: {}, under: {} },
  'U6 field': { traces: {}, under: {} },
  'U7 kinetic': { traces: {}, under: { s1: ['now', 'move'], s2: ['now'], s5: ['now'] } },
};

describe('the base patterns report what they draw over time (2026-11-30)', () => {
  const unseen = unseenDirections();

  it('covers every timeline figure of the accepted unseen cases (U1–U7), kinetic and field', () => {
    const timelines = unseen.filter((u) => !isRefusal(u.drawn) && u.drawn.motion.kind === 'timeline' && ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'].includes(u.case.id));
    expect(timelines.map((u) => `${u.case.id} ${u.idiom}`).sort()).toEqual(Object.keys(MAPS).sort());
  });

  for (const [key, check] of Object.entries(MAPS))
    it(`${key}: reports exactly the phases its marks are drawn in, read from the frames`, () => {
      const [id, idiom] = key.split(' ');
      const u = unseen.find((x) => x.case.id === id && x.idiom === idiom)!;
      if (isRefusal(u.drawn)) throw new Error(`${key} is refused`);
      const read = readReport(u.drawn, u.case.rep, check);
      expect(read.mismatched, 'report against frames').toEqual([]);
      expect(read.unmapped, 'reported but not mapped').toEqual([]);
      expect(read.decided, 'pending, yet reported').toEqual([]);
      expect({ traces: read.traces, under: read.under }).toEqual(READ[key]);
    });

  it('before and after: U4 kinetic ends each place and the fill with their phases; U5 kinetic ends the place and the feeling', () => {
    const frame = (id: string, idiom: string, at: number) => {
      const u = unseen.find((x) => x.case.id === id && x.idiom === idiom)!;
      if (isRefusal(u.drawn)) throw new Error('refused');
      return [...drawnKeys(u.drawn, at)];
    };
    const has = (els: string[], ids: string[]) => ids.filter((x) => els.includes(x));
    // U4. Before: the warehouse base in both phases, the overflow base from the first, phase 1 filled through the second.
    const u4 = ['phase1-base', 'phase2-base', 'phase1@tonal', 'phase1', 'phase2', 'depends'];
    expect(has(frame('U4', 'kinetic', 0.4), u4)).toEqual(['phase1-base', 'phase1', 'phase2']);
    expect(has(frame('U4', 'kinetic', 0.9), u4)).toEqual(['phase2-base', 'phase1', 'phase2', 'depends']);
    // U5. Before: the checkout's plane and the feeling's ring stayed into "now". You stay throughout.
    const u5 = ['checkout', 'felt', 'me', 'own-label', 's6-open'];
    expect(has(frame('U5', 'kinetic', 0.4), u5)).toEqual(['checkout', 'felt', 'me', 'own-label']);
    expect(has(frame('U5', 'kinetic', 0.9), u5)).toEqual(['me', 'own-label', 's6-open']);
  });
});
