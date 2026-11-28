import { elementsOf } from '../composition/scene';
import type { Representation, Statement } from './contract';
import { Registry, dispatch, isRefused } from './dispatch';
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
 * report are not checked: only the dependency pattern's kinetic figure reports, for its `depends-on`.
 * A figure that isn't a timeline shows everything in every phase (the still rule, 2026-11-28). Small
 * neutral fixtures, written for these tests.
 */

const setting: Setting = {
  theme: 'action',
  words: { a: 'One', b: 'Two', ball: 'Ball', top: 'Top', bottom: 'Bottom' },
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
  it('the regression: a dependency held in the first of two phases is drawn on into the second, so dispatch refuses it', () => {
    const rep = dependency(['first']);
    // The drawing fact: the dependency pattern's kinetic figure draws its line on through phase 2.
    const pattern = registry.patternsOf('kinetic').find((p) => p.name === 'dependency')!;
    const figure = pattern.draw(rep, context);
    expect(showing(figure, 0.25, 'd1')).toContain('depends');
    expect(showing(figure, 0.75, 'd1')).toContain('depends');
    expect(figure.shownIn).toEqual({ d1: ['first', 'second'] });
    // The safeguard: dispatch refuses it, as unsupported by this renderer, and says why.
    const d = dispatch(registry, 'kinetic', rep, context);
    expect(isRefused(d)).toBe(true);
    if (!isRefused(d)) return;
    expect(d.refusal.kind).toBe('unsupported');
    // Refused by the pattern, and again by the composition on its base, which carries the same report.
    expect(d.refusal.temporal).toEqual([
      { pattern: 'dependency', statement: 'd1', stated: ['first'], shown: ['first', 'second'] },
      { pattern: 'composition (base dependency)', statement: 'd1', stated: ['first'], shown: ['first', 'second'] },
    ]);
    expect(d.refusal.tried.find((t) => t.pattern === 'dependency')!.lacks).toEqual(["shows the state 'd1' (depends-on) in first, second; it holds only in first"]);
    expect(d.refusal.tried.find((t) => t.pattern === 'composition')!.lacks).toEqual(["as base, dependency: shows the state 'd1' (depends-on) in first, second; it holds only in first"]);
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
