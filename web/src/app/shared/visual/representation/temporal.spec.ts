import { elementsOf } from '../composition/scene';
import { PREDICATES, PredicateName, Representation, Statement } from './contract';
import { Registry, TEMPORAL_AMBIGUOUS, TEMPORAL_STATES, TEMPORAL_UNCHECKED, dispatch, isRefused, temporalExcess, temporallyChecked } from './dispatch';
import type { Dispatchable } from './dispatch';
import { DrawContext, registerGeneral } from './general';
import { KINETIC_RULES } from './idioms/kinetic';
import { SPATIAL_RULES } from './idioms/spatial';
import { citesOf } from './kit/elements';
import { Figure, Setting } from './setting';

/**
 * S12: the temporal safeguard at dispatch (opt-in pilot). A figure may report, for statements it
 * shows, the phases in which it shows them (`shownIn`). Dispatch refuses a reported state shown
 * beyond its stated phases. Events are never refused. In a timeline figure, statements it doesn't
 * report are not checked. Since 2026-11-30 the engine's general patterns report what they draw (reports.spec.ts).
 * A figure that isn't a timeline shows everything in every phase (the still rule, 2026-11-28). A
 * predicate the lists don't name is checked as a state (fails closed, 2026-11-29). A composition's
 * additions draw only in their statements' phases, and report it (2026-11-29). Small neutral fixtures,
 * written for these tests.
 */

const setting: Setting = {
  theme: 'action',
  words: { a: 'One', b: 'Two', ball: 'Ball', top: 'Top', bottom: 'Bottom', job: 'Job', tower: 'Tower', x: 'This', y: 'That' },
  scene: (idiom) => ({ id: `engine.temporal.${idiom}`, seed: `engine-temporal-${idiom}` }),
  alt: (rep) => `A figure of ${rep.statements.length} statements.`,
};
const context: DrawContext = { setting, tuning: KINETIC_RULES, finish: {} };
const registry = registerGeneral(new Registry<DrawContext, Figure>());

/** Two phases, and a dependency held in the phases given (all phases when none). */
function dependency(phases: readonly string[] | undefined, time: readonly string[] = ['first', 'second']): Representation {
  const d1: Statement = { id: 'd1', say: { p: 'depends-on', what: 'a', on: 'b' }, commitment: 'reported', ...(phases ? { phases } : {}) };
  return { v: 1, id: 'T', elements: [{ id: 'a', kind: 'process' }, { id: 'b', kind: 'presence' }], statements: [d1], time: { phases: time }, facets: {} };
}

/** The elements standing for a statement at a moment of a figure. */
const showing = (f: Figure, at: number, id: string) => elementsOf(f.compose(at).scene).filter(({ element }) => citesOf(element.purpose).includes(id)).map(({ element }) => element.id);

describe('S12: the temporal safeguard at dispatch (opt-in pilot)', () => {
  it('the regression: a dependency held in the first of two phases, once drawn on into the second, now ends with its phase (2026-11-30)', () => {
    const rep = dependency(['first']);
    // The drawing fact: before 2026-11-30 the dependency pattern's kinetic figure drew its line on through
    // phase 2, reported it, and dispatch refused the case. Now the line is drawn only while it holds.
    const pattern = registry.patternsOf('kinetic').find((p) => p.name === 'dependency')!;
    const figure = pattern.draw(rep, context);
    expect(showing(figure, 0.25, 'd1')).toContain('depends');
    expect(showing(figure, 0.75, 'd1')).not.toContain('depends');
    expect(figure.shownIn).toEqual({ d1: ['first'] });
    const d = dispatch(registry, 'kinetic', rep, context);
    expect(isRefused(d) ? d.refusal : d.choice.pattern).toBe('dependency');
  });

  it('the safeguard: a figure that reports a state beyond its phases is refused, and the refusal says why', () => {
    // A test pattern reporting what the dependency pattern used to draw: the line on into the second phase.
    const rep = dependency(['first']);
    const r = new Registry<object, Dispatchable>().register({ name: 'drawn-on', idiom: 'test', draws: ['depends-on'], lacks: () => [], draw: (x) => ({ coverage: { shown: x.statements.map((s) => ({ id: s.id, how: 'test' })), notShown: [] }, motion: { kind: 'timeline' }, shownIn: { d1: ['first', 'second'] } }) });
    const d = dispatch(r, 'test', rep, {});
    expect(isRefused(d)).toBe(true);
    if (!isRefused(d)) return;
    expect(d.refusal.kind).toBe('unsupported');
    expect(d.refusal.temporal).toEqual([{ pattern: 'drawn-on', statement: 'd1', stated: ['first'], shown: ['first', 'second'] }]);
    expect(d.refusal.tried.find((x) => x.pattern === 'drawn-on')!.lacks).toEqual(["shows the state 'd1' (depends-on) in first, second; it holds only in first"]);
  });

  it('draws a dependency held in its last phase, or in every phase, or in the only phase, as before', () => {
    for (const [what, rep] of [
      ['held in the last phase', dependency(['second'])],
      ['in every phase (no phases)', dependency(undefined)],
      ['in the only phase', dependency(['only'], ['only'])],
    ] as const) {
      const d = dispatch(registry, 'kinetic', rep, context);
      expect(isRefused(d), what).toBe(false);
      if (!isRefused(d)) expect(d.choice.pattern, what).toBe('dependency');
    }
  });

  it('the contrast: a one-time event drawn at its starting phase stays drawn', () => {
    // The engine's motion pattern: a route in the first of two phases.
    const rep: Representation = {
      v: 1,
      id: 'E',
      elements: [{ id: 'ball', kind: 'object' }, { id: 'top', kind: 'place' }, { id: 'bottom', kind: 'place' }],
      statements: [{ id: 'f1', say: { p: 'flows', what: 'ball', from: 'top', to: 'bottom' }, commitment: 'reported', phases: ['first'] }],
      time: { phases: ['first', 'second'] },
      facets: {},
    };
    const d = dispatch(registry, 'kinetic', rep, context);
    expect(isRefused(d)).toBe(false);
  });

  it('checks states only, whatever the pattern: a reported event shown past its phase is drawn, a reported state is refused', () => {
    const rep = (p: 'flows' | 'located-in'): Representation => ({
      v: 1,
      id: 'X',
      elements: [{ id: 'ball', kind: 'object' }, { id: 'top', kind: 'place' }, { id: 'bottom', kind: 'place' }],
      statements: [{ id: 's1', say: p === 'flows' ? { p, what: 'ball', from: 'top', to: 'bottom' } : { p, what: 'ball', place: 'top' }, commitment: 'reported', phases: ['first'] }],
      time: { phases: ['first', 'second'] },
      facets: {},
    });
    // A test pattern that reports every statement as shown in both phases.
    const r = new Registry<object, Dispatchable>();
    r.register({ name: 'reports-both', idiom: 'test', draws: ['flows', 'located-in'], lacks: () => [], draw: (x) => ({ coverage: { shown: x.statements.map((s) => ({ id: s.id, how: 'test' })), notShown: [] }, shownIn: { s1: ['first', 'second'] } }) });
    expect(isRefused(dispatch(r, 'test', rep('flows'), {}))).toBe(false);
    const refused = dispatch(r, 'test', rep('located-in'), {});
    expect(isRefused(refused) && refused.refusal.temporal).toEqual([{ pattern: 'reports-both', statement: 's1', stated: ['first'], shown: ['first', 'second'] }]);
  });

  it('the still rule: a still or viewpoint figure shows a phase-scoped state in every phase, so it is refused', () => {
    const spatial: DrawContext = { setting, tuning: SPATIAL_RULES, finish: {} };
    const d = dispatch(registry, 'spatial', dependency(['first']), spatial);
    expect(isRefused(d)).toBe(true);
    if (!isRefused(d)) return;
    expect([d.refusal.kind, d.refusal.temporal]).toEqual([
      'unsupported',
      [
        { pattern: 'dependency', statement: 'd1', stated: ['first'], shown: ['first', 'second'] },
        { pattern: 'composition (base dependency)', statement: 'd1', stated: ['first'], shown: ['first', 'second'] },
      ],
    ]);
    // Unchanged: a dependency in every phase, or in a representation of one phase.
    for (const rep of [dependency(undefined), dependency(['only'], ['only'])]) expect(isRefused(dispatch(registry, 'spatial', rep, spatial))).toBe(false);
  });

  it('the still rule refuses states only, and only in figures that are not timelines', () => {
    const rep = (p: 'flows' | 'located-in'): Representation => ({
      v: 1,
      id: 'S',
      elements: [{ id: 'ball', kind: 'object' }, { id: 'top', kind: 'place' }, { id: 'bottom', kind: 'place' }],
      statements: [{ id: 's1', say: p === 'flows' ? { p, what: 'ball', from: 'top', to: 'bottom' } : { p, what: 'ball', place: 'top' }, commitment: 'reported', phases: ['first'] }],
      time: { phases: ['first', 'second'] },
      facets: {},
    });
    // Test patterns that report nothing: what they show over time comes from their motion alone.
    const drawn = (kind: string) => (x: Representation): Dispatchable => ({ coverage: { shown: x.statements.map((s) => ({ id: s.id, how: 'test' })), notShown: [] }, motion: { kind } });
    for (const kind of ['still', 'viewpoint']) {
      const r = new Registry<object, Dispatchable>().register({ name: kind, idiom: 'test', draws: ['flows', 'located-in'], lacks: () => [], draw: drawn(kind) });
      expect(isRefused(dispatch(r, 'test', rep('flows'), {})), `${kind}: an event`).toBe(false);
      const refused = dispatch(r, 'test', rep('located-in'), {});
      expect(isRefused(refused) && refused.refusal.temporal, `${kind}: a state`).toEqual([{ pattern: kind, statement: 's1', stated: ['first'], shown: ['first', 'second'] }]);
    }
    // A timeline figure that reports nothing is not checked (the pilot's opt-in, unchanged).
    const timeline = new Registry<object, Dispatchable>().register({ name: 'timeline', idiom: 'test', draws: ['located-in'], lacks: () => [], draw: drawn('timeline') });
    expect(isRefused(dispatch(timeline, 'test', rep('located-in'), {}))).toBe(false);
  });

  it('says what kind each refusal is: invalid input, or unsupported by this renderer', () => {
    const invalid: Representation = { ...dependency(['first']), statements: [{ id: 'd1', say: { p: 'depends-on', what: 'a', on: 'nobody' }, commitment: 'reported' }] };
    const i = dispatch(registry, 'kinetic', invalid, context);
    expect(isRefused(i) && [i.refusal.kind, i.refusal.tried, i.refusal.problems!.length > 0]).toEqual(['invalid', [], true]);
    const undrawn: Representation = { ...dependency(undefined), statements: [{ id: 's1', say: { p: 'sends', from: 'b', item: 'a', to: 'b' }, commitment: 'reported' }] };
    const u = dispatch(registry, 'kinetic', undrawn, context);
    expect(isRefused(u) && [u.refusal.kind, u.refusal.temporal]).toEqual(['unsupported', undefined]);
  });
});

describe('S12: the classification fails closed (2026-11-29)', () => {
  it('names every predicate exactly once: a state checked, or unchecked with why; both lists as the pilot left them', () => {
    const all = Object.keys(PREDICATES) as PredicateName[];
    for (const p of all) expect(TEMPORAL_STATES.includes(p) !== p in TEMPORAL_UNCHECKED, p).toBe(true);
    for (const [p, why] of Object.entries(TEMPORAL_UNCHECKED)) expect(why!.length, p).toBeGreaterThan(0);
    // Unchanged: the pilot's thirteen states are checked, and nothing else is.
    expect(all.filter((p) => temporallyChecked(p))).toEqual(all.filter((p) => TEMPORAL_STATES.includes(p)));
    expect(TEMPORAL_STATES.length).toBe(13);
  });

  it('labels the six ambiguous predicates "decision pending", and changes nothing: contact stays checked, the rest unchecked', () => {
    expect([...TEMPORAL_AMBIGUOUS].sort()).toEqual(['causes', 'contact', 'displaced', 'flows', 'joins', 'reacts']);
    expect(TEMPORAL_AMBIGUOUS.filter((p) => temporallyChecked(p))).toEqual(['contact']);
    for (const p of TEMPORAL_AMBIGUOUS.filter((x) => x !== 'contact')) expect(TEMPORAL_UNCHECKED[p], p).toMatch(/^ambiguous, decision pending/);
    // Open: questions and possibility sets are not checked yet.
    expect([temporallyChecked('question'), temporallyChecked('alternatives')]).toEqual([false, false]);
  });

  it('checks a predicate on neither list as a state', () => {
    const rep: Representation = {
      v: 1,
      id: 'N',
      elements: [{ id: 'a', kind: 'object' }],
      statements: [{ id: 'n1', say: { p: 'newly-added', what: 'a' } as unknown as Statement['say'], commitment: 'reported', phases: ['first'] }],
      time: { phases: ['first', 'second'] },
      facets: {},
    };
    expect(temporallyChecked('newly-added')).toBe(true);
    const figure: Dispatchable = { coverage: { shown: [{ id: 'n1', how: 'test' }], notShown: [] }, shownIn: { n1: ['first', 'second'] } };
    expect(temporalExcess(rep, figure, 'test')).toEqual([{ pattern: 'test', statement: 'n1', stated: ['first'], shown: ['first', 'second'] }]);
    // An unchecked event in the same place is not refused.
    const sent: Representation = { ...rep, elements: [{ id: 'a', kind: 'object' }, { id: 'b', kind: 'presence' }], statements: [{ id: 'n1', say: { p: 'sends', from: 'b', item: 'a', to: 'b' }, commitment: 'reported', phases: ['first'] }] };
    expect(temporalExcess(sent, figure, 'test')).toEqual([]);
  });
});

describe('S12: composition additions keep to their phases (2026-11-29)', () => {
  const PHASES = ['first', 'second', 'third'];
  const AT = { first: 1 / 6, second: 0.5, third: 5 / 6 };
  const ELEMENTS: Representation['elements'] = [
    { id: 'ball', kind: 'object' },
    { id: 'top', kind: 'place' },
    { id: 'bottom', kind: 'place' },
    { id: 'job', kind: 'process' },
    { id: 'tower', kind: 'object' },
  ];
  /** A route the motion base draws, and the statements left to the additions. */
  const scene = (rest: Statement[], route: Partial<Statement> = {}, time = PHASES): Representation => ({
    v: 1,
    id: 'C',
    elements: ELEMENTS,
    statements: [{ id: 'f1', say: { p: 'flows', what: 'ball', from: 'top', to: 'bottom' }, commitment: 'reported', ...route }, ...rest],
    time: { phases: time },
    facets: {},
  });
  const composed = (rep: Representation) => {
    const d = dispatch(registry, 'kinetic', rep, context);
    if (isRefused(d)) throw new Error(JSON.stringify(d.refusal.tried));
    expect(d.choice.composition?.base).toBe('motion');
    return d.figure;
  };
  const ids = (f: Figure, at: number) => elementsOf(f.compose(at).scene).map(({ element }) => element.id);

  it('draws an addition only in its phases, not before them or after, and reports exactly that', () => {
    const f = composed(scene([{ id: 'w1', say: { p: 'waiting', what: 'job', for: 'ball' }, commitment: 'reported', phases: ['second'] }]));
    expect(showing(f, AT.first, 'w1')).toEqual([]);
    expect(showing(f, AT.second, 'w1').sort()).toEqual(['job-added', 'job-added-label', 'w1-boundary', 'w1-held']);
    expect(showing(f, AT.third, 'w1')).toEqual([]);
    expect(f.shownIn).toEqual({ w1: ['second'] });
  });

  it('keeps a shared participant drawn while any statement that uses it holds; only the relation ends', () => {
    // The tower: depended on in the second phase only, its time open throughout (as U6's volcano).
    const f = composed(
      scene([
        { id: 'd1', say: { p: 'depends-on', what: 'tower', on: 'ball' }, commitment: 'reported', phases: ['second'] },
        { id: 'q1', say: { p: 'question', about: 'tower', asks: 'time' }, commitment: 'unknown' },
      ]),
    );
    for (const at of Object.values(AT)) expect(ids(f, at), `at ${at}`).toEqual(expect.arrayContaining(['tower-added', 'tower-added-label', 'q1-open']));
    expect([AT.first, AT.second, AT.third].map((at) => ids(f, at).includes('d1-line'))).toEqual([false, true, false]);
    // In the first and third phases the tower stands for the question; in the second, for the dependency, as before.
    expect(showing(f, AT.first, 'q1')).toContain('tower-added');
    expect(showing(f, AT.second, 'd1')).toContain('tower-added');
    // The ball, which the base draws, is there in every phase.
    for (const at of Object.values(AT)) expect(ids(f, at)).toContain('ball');
    expect(f.shownIn).toEqual({ d1: ['second'], q1: PHASES });
  });

  it('keeps every added thing where it is: places never depend on the moment drawn first', () => {
    const rep = scene([
      { id: 'd1', say: { p: 'depends-on', what: 'tower', on: 'ball' }, commitment: 'reported', phases: ['first'] },
      { id: 'w1', say: { p: 'waiting', what: 'job', for: 'ball' }, commitment: 'reported', phases: ['third'] },
    ]);
    const element = (f: Figure, at: number, id: string) => JSON.stringify(elementsOf(f.compose(at).scene).find(({ element: e }) => e.id === id)?.element);
    const f = composed(rep);
    const g = composed(rep);
    g.compose(AT.third);
    expect(element(g, AT.first, 'tower-added')).toBe(element(f, AT.first, 'tower-added'));
    expect(element(f, AT.third, 'job-added')).toBe(element(g, AT.third, 'job-added'));
  });

  it('leaves events alone: the base still draws a route past its phase, and the figure is drawn', () => {
    const f = composed(scene([{ id: 'w1', say: { p: 'waiting', what: 'job', for: 'ball' }, commitment: 'reported' }], { phases: ['first'] }, ['first', 'second']));
    expect(showing(f, 0.9, 'f1')).toContain('mover-trace');
    expect(showing(f, 0.9, 'w1')).toContain('w1-held');
  });

  it('reports the kinetic possibility ring in the last phase, where it grows in', () => {
    const f = composed(
      scene([
        { id: 'q1', say: { p: 'question', about: 'job', asks: 'fate' }, commitment: 'unknown' },
        { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['x', 'y'], origin: 'source' }, commitment: 'possible' },
      ]),
    );
    expect(f.shownIn).toEqual({ q1: PHASES, a1: ['third'] });
    expect([AT.first, AT.second, AT.third].map((at) => showing(f, at, 'a1').length > 0)).toEqual([false, false, true]);
  });

  it('where the base keeps other time, draws additions at every moment, reports that, and so refuses a phase-scoped one', () => {
    // The felt base with a possibility set: its timeline has a step beyond the phases (the probe's U5 + alternatives).
    const d = dispatch(
      registry,
      'kinetic',
      {
        v: 1,
        id: 'F',
        elements: [{ id: 'me', kind: 'presence', own: true }, { id: 'room', kind: 'place' }, { id: 'tower', kind: 'object' }, { id: 'top', kind: 'place' }],
        statements: [
          { id: 'e1', say: { p: 'feels', who: 'me', charge: 0.5 }, commitment: 'reported' },
          { id: 'e2', say: { p: 'located-in', what: 'me', place: 'room' }, commitment: 'reported' },
          { id: 'q1', say: { p: 'question', about: 'e1', asks: 'cause' }, commitment: 'unknown' },
          { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['x', 'y'], origin: 'source' }, commitment: 'possible' },
          { id: 'l1', say: { p: 'located-in', what: 'tower', place: 'top' }, commitment: 'reported', phases: ['first'] },
        ],
        time: { phases: ['first', 'second'] },
        facets: {},
      },
      context,
    );
    expect(isRefused(d)).toBe(true);
    if (isRefused(d)) expect(d.refusal.temporal?.filter((x) => x.pattern.startsWith('composition'))).toEqual([{ pattern: 'composition (base felt)', statement: 'l1', stated: ['first'], shown: ['first', 'second'] }]);
  });
});
