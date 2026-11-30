import type { Representation, Statement } from './contract';
import { Registry, dispatch, isRefused, temporallyChecked } from './dispatch';
import { DrawContext, registerGeneral } from './general';
import { FIELD_RULES } from './idioms/field';
import { KINETIC_RULES } from './idioms/kinetic';
import { Figure, Setting } from './setting';
import { ReportCheck, Windows, drawnKeys, readReport } from './testing/shown';

/**
 * S12: the general patterns report what they draw over time (2026-11-30), read back from their rendered
 * frames. Neutral fixtures of three phases, with statements held in the first and third but not the
 * second, in every timeline figure: felt, dependency, motion and carrying in the kinetic idiom, and
 * motion and carrying moving in the field idiom. The depiction maps are the only hand-written input.
 */

const setting: Setting = {
  theme: 'action',
  words: { me: 'Me', room: 'Room', job: 'Job', other: 'Other', project: 'Project', team: 'Team', site: 'Site', ball: 'Ball', top: 'Top', bottom: 'Bottom', box: 'Box', river: 'River', hills: 'Hills', sea: 'Sea', sand: 'Sand', x: 'This', y: 'That' },
  scene: (idiom) => ({ id: `engine.reports.${idiom}`, seed: `engine-reports-${idiom}` }),
  alt: (rep) => `A figure of ${rep.statements.length} statements.`,
};
const registry = registerGeneral(new Registry<DrawContext, Figure>());
const context = (idiom: 'kinetic' | 'field'): DrawContext => ({ setting, tuning: idiom === 'kinetic' ? KINETIC_RULES : FIELD_RULES, finish: {} });
const draw = (idiom: 'kinetic' | 'field', pattern: string, rep: Representation) => registry.patternsOf(idiom).find((p) => p.name === pattern)!.draw(rep, context(idiom));

const PHASES = ['a', 'b', 'c'];
const ONE_AND_THREE = ['a', 'c'];
const rep = (id: string, elements: Representation['elements'], statements: Statement[], facets: Representation['facets'] = {}): Representation => ({ v: 1, id, elements, statements, time: { phases: PHASES }, facets });
const s = (id: string, say: Statement['say'], phases?: string[], commitment: Statement['commitment'] = 'reported'): Statement => ({ id, say, commitment, ...(phases ? { phases } : {}) });

/** Checks a figure's report against its frames, and returns what the frames show beyond it. */
function checked(f: Figure, r: Representation, check: ReportCheck, windows?: Windows) {
  const read = readReport(f, r, check, windows);
  expect(read.mismatched, 'report against frames').toEqual([]);
  expect(read.unmapped, 'reported but not mapped').toEqual([]);
  expect(read.decided, 'pending, yet reported').toEqual([]);
  return { traces: read.traces, under: read.under };
}

describe('S12: the general patterns report what they draw over time (2026-11-30)', () => {
  it('felt, kinetic: the feeling and the place only in the first and third phases, you throughout; the possibilities at the end', () => {
    const r = rep('F', [{ id: 'me', kind: 'presence', own: true }, { id: 'room', kind: 'place' }], [
      s('e1', { p: 'feels', who: 'me', charge: 0.5 }, ONE_AND_THREE),
      s('e2', { p: 'located-in', what: 'me', place: 'room' }, ONE_AND_THREE),
      s('q1', { p: 'question', about: 'e1', asks: 'cause' }, undefined, 'unknown'),
      s('a1', { p: 'alternatives', question: 'q1', options: ['x', 'y'], origin: 'source' }, undefined, 'possible'),
    ]);
    const f = draw('kinetic', 'felt', r);
    // Its timeline has a step after the phases (the possibilities): the phases run in steps of stepMs, and that step ends the last.
    const d = 3 * KINETIC_RULES.stepMs + 700;
    const step = KINETIC_RULES.stepMs / d;
    const windows: Windows = [[0, step], [step, 2 * step], [2 * step, 1]];
    expect(checked(f, r, { reported: { e1: ['felt'], e2: ['room', 'place-label'], q1: ['possible-1', 'possible-2'], a1: ['possible-1', 'possible-2'] } }, windows)).toEqual({
      traces: {},
      under: { q1: ['a', 'b'], a1: ['a', 'b'] },
    });
    expect(f.shownIn).toEqual({ e1: ONE_AND_THREE, e2: ONE_AND_THREE, a1: ['c'], q1: ['c'] });
    // You stay in the second phase, without the place or the feeling.
    const mid = drawnKeys(f, 1.5 * step);
    expect([mid.has('me'), mid.has('own-label'), mid.has('room'), mid.has('felt')]).toEqual([true, true, false, false]);
  });

  const dependencyCase = (q: string[]) =>
    rep(
      'D',
      [{ id: 'job', kind: 'process' }, { id: 'other', kind: 'process' }, { id: 'project', kind: 'process' }, { id: 'team', kind: 'presence' }, { id: 'site', kind: 'place' }],
      [
        s('d1', { p: 'depends-on', what: 'job', on: 'team' }, ONE_AND_THREE),
        s('p1', { p: 'part-of', part: 'job', whole: 'project' }),
        s('p2', { p: 'part-of', part: 'other', whole: 'project' }),
        s('c1', { p: 'complete', what: 'other' }, ONE_AND_THREE),
        s('l1', { p: 'located-in', what: 'other', place: 'site' }, ONE_AND_THREE),
        s('q1', { p: 'question', about: 'team', asks: 'whether' }, q, 'unknown'),
      ],
    );
  const DEPENDENCY: ReportCheck = {
    reported: { d1: ['depends'], p1: ['project', 'whole-label'], p2: ['project', 'whole-label'], c1: ['other-filling', 'other@tonal'], l1: ['other-base', 'other-place-label'], q1: ['open'] },
  };

  it('dependency, kinetic: the line, the fill and the base only in the first and third phases; the parts and the whole throughout', () => {
    const r = dependencyCase(['c']);
    const f = draw('kinetic', 'dependency', r);
    expect(checked(f, r, DEPENDENCY)).toEqual({ traces: {}, under: {} });
    expect(f.shownIn).toEqual({ d1: ONE_AND_THREE, q1: ['c'], c1: ONE_AND_THREE, l1: ONE_AND_THREE, p1: PHASES, p2: PHASES });
    const mid = drawnKeys(f, 0.5);
    expect(['job', 'other', 'team-1', 'project', 'depends', 'other@tonal', 'other-base'].map((k) => mid.has(k))).toEqual([true, true, true, true, false, false, false]);
  });

  it('an accurate report on an unchecked predicate leaves it unchecked: a question drawn beyond its phase is not refused', () => {
    // The open ring is drawn once the line is complete: in the third phase, though the question is stated in the first.
    const r = dependencyCase(['a']);
    const f = draw('kinetic', 'dependency', r);
    expect(checked(f, r, DEPENDENCY).under).toEqual({ q1: ['a'] });
    expect(f.shownIn!['q1']).toEqual(['c']);
    expect(temporallyChecked('question')).toBe(false);
    expect(isRefused(dispatch(registry, 'kinetic', r, context('kinetic')))).toBe(false);
  });

  const motionCase = (contact: string[]) =>
    rep(
      'M',
      [{ id: 'ball', kind: 'object' }, { id: 'top', kind: 'place' }, { id: 'bottom', kind: 'place' }, { id: 'box', kind: 'object' }],
      [
        s('f1', { p: 'flows', what: 'ball', from: 'top', to: 'bottom' }, ['a']),
        s('a1', { p: 'above', a: 'top', b: 'bottom' }, undefined, 'implied'),
        s('c1', { p: 'contact', a: 'ball', b: 'box' }, contact),
        s('d1', { p: 'displaced', what: 'box', by: 'ball' }, ['c']),
        s('q1', { p: 'question', about: 'box', asks: 'fate' }, undefined, 'unknown'),
        s('fm', { p: 'form', what: 'ball', feature: 'round' }, undefined, 'implied'),
      ],
      { field: { quality: 'agitation', source: 'f1', evolves: true } },
    );

  it('motion, kinetic: the meeting in its phase, the height and forms throughout; the route left pending, its trace flagged', () => {
    const check: ReportCheck = { reported: { a1: ['top'], c1: ['meeting'], q1: ['box-range'], fm: ['ball'] }, pending: { f1: ['mover-trace'], d1: ['box-range'] } };
    const r = motionCase(['b']);
    expect(checked(draw('kinetic', 'motion', r), r, check)).toEqual({ traces: { f1: ['b', 'c'] }, under: { q1: ['a', 'b'] } });
    // Held in the first and third phases, the meeting is drawn in the first only: under-display, logged.
    const r13 = motionCase(ONE_AND_THREE);
    const f13 = draw('kinetic', 'motion', r13);
    expect(checked(f13, r13, check)).toEqual({ traces: { f1: ['b', 'c'] }, under: { c1: ['c'], q1: ['a', 'b'] } });
    expect(f13.shownIn!['c1']).toEqual(['a']);
  });

  it('motion, moving field: the height and the open fate reported; the route and the disturbance pending, flagged', () => {
    const r = motionCase(['b']);
    const f = draw('field', 'motion', r);
    expect(f.motion.kind).toBe('timeline');
    const check: ReportCheck = { reported: { a1: ['lanes'], q1: ['open-lanes'] }, pending: { f1: ['lanes'], c1: ['disturbance'], d1: ['moved-lanes'] } };
    expect(checked(f, r, check)).toEqual({ traces: { f1: ['b', 'c'], c1: ['c'] }, under: { q1: ['a', 'b'] } });
  });

  const carryingCase = () =>
    rep(
      'C',
      [{ id: 'river', kind: 'object' }, { id: 'hills', kind: 'place' }, { id: 'sea', kind: 'place' }, { id: 'sand', kind: 'object' }],
      [
        s('f1', { p: 'flows', what: 'river', from: 'hills', to: 'sea' }, ['a']),
        s('d1', { p: 'displaced', what: 'sand', by: 'river' }, ['a']),
        s('fm', { p: 'form', what: 'hills', feature: 'slope' }, undefined, 'implied'),
        s('q1', { p: 'question', about: 'river', asks: 'motion' }, ['c'], 'unknown'),
      ],
      { field: { quality: 'density', source: 'f1', evolves: true } },
    );

  it('carrying, kinetic: the open course from its phase, the start’s form throughout; the stream and what it carries pending, flagged', () => {
    const r = carryingCase();
    const check: ReportCheck = { reported: { q1: ['course-open'], fm: ['hills'] }, pending: { f1: ['river'], d1: ['sand-1', 'sand-2', 'sand-3'] } };
    expect(checked(draw('kinetic', 'motion', r), r, check)).toEqual({ traces: { f1: ['b', 'c'], d1: ['b', 'c'] }, under: {} });
  });

  it('carrying, moving field: the open course reported; the lanes pending, flagged', () => {
    const r = carryingCase();
    const f = draw('field', 'motion', r);
    expect(f.motion.kind).toBe('timeline');
    const check: ReportCheck = { reported: { q1: ['course-open'] }, pending: { f1: ['lanes'], d1: ['lanes'] } };
    expect(checked(f, r, check)).toEqual({ traces: { f1: ['b', 'c'], d1: ['b', 'c'] }, under: {} });
  });
});
