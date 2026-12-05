import { unseenDirections } from './figures';
import { fieldChoice } from './idioms/field';
import { kineticChoice } from './idioms/kinetic';
import { isRefusal } from './idioms/registry';
import { spatialChoice } from './idioms/spatial';
import { problemsOf } from './study-page';
import { UNSEEN } from './unseen';

/**
 * STUDY CODE, revision 7 (findings-revision-7.md): composition across patterns. golden.spec.ts proves
 * every accepted figure unchanged; these pin what composition draws, what it refuses, and why.
 */
describe('revision 7: composition across patterns', () => {
  const unseen = unseenDirections();
  const outcome = (id: string) => unseen.filter((u) => u.case.id === id).map((u) => `${u.idiom}:${isRefusal(u.drawn) ? 'refused' : 'drawn'}`).join(' ');
  const pattern = (id: string, fn: typeof kineticChoice) => fn(UNSEEN.find((x) => x.id === id)!).choice.pattern;

  it('composes U6 and U7 in every idiom, and U5 in two (its spatial figure would put the wallet inside the shop)', () => {
    // The still rule (2026-11-28) also refuses U5's field figure, U6's spatial figure and U7's field
    // figure: each is a still showing a state held only in some phases, in every phase.
    expect(outcome('U5')).toBe('spatial:refused kinetic:drawn field:refused');
    expect(outcome('U6')).toBe('spatial:refused kinetic:drawn field:drawn');
    expect(outcome('U7')).toBe('spatial:drawn kinetic:drawn field:refused');
    expect(pattern('U5', kineticChoice)).toBe('composed: felt + 2');
    expect(pattern('U6', kineticChoice)).toBe('composed: motion + 4');
    expect(pattern('U7', kineticChoice)).toBe('composed: dependency + 3');
    expect(pattern('U6', fieldChoice as typeof kineticChoice)).toBe('composed: motion + 4');
    expect(pattern('U7', spatialChoice as typeof kineticChoice)).toBe('composed: dependency + 3');
  });

  it('refuses those stills for the still rule, naming the state and its phases', () => {
    const refusal = (id: string, idiom: string) => {
      const u = unseen.find((x) => x.case.id === id && x.idiom === idiom)!;
      return isRefusal(u.drawn) ? u.drawn.tried.flatMap((t) => t.lacks).filter((l) => l.includes('it holds only in')) : [];
    };
    expect(refusal('U5', 'field').length).toBeGreaterThan(0);
    expect(refusal('U6', 'spatial').some((l) => l.includes("'s1' (located-in)") && l.endsWith('it holds only in rise'))).toBe(true);
    expect(refusal('U7', 'field').some((l) => l.includes("'s3' (waiting)") && l.endsWith('it holds only in now'))).toBe(true);
  });

  it('draws every composed figure as a valid scene, with nothing inferred cited', () => {
    for (const u of unseen.filter((x) => ['U5', 'U6', 'U7'].includes(x.case.id))) {
      if (isRefusal(u.drawn)) continue;
      expect(problemsOf(u.drawn), `${u.case.id} ${u.idiom}`).toEqual([]);
      const inferred = u.case.rep.statements.filter((s) => s.commitment === 'inferred').map((s) => s.id);
      const json = JSON.stringify([0, 0.5, 1].map((at) => (isRefusal(u.drawn) ? null : u.drawn.compose(at))));
      for (const id of inferred) expect(json.includes(`[${id}]`) || json.includes(`,${id}]`) || json.includes(`[${id},`) || json.includes(`,${id},`), `${u.case.id} ${u.idiom} draws ${id}`).toBe(false);
    }
  });

  it('refuses the third blind set (U8–U10) in every idiom, run unchanged (a finding)', () => {
    for (const id of ['U8', 'U9', 'U10']) expect(outcome(id), id).toBe('spatial:refused kinetic:refused field:refused');
  });

  // Revision 8 (amendment 5): the same patterns, cases and idioms; their refusal reasons are now the
  // declared needs (draws.ts), where revision 7 recorded "fails on this case".
  it('refuses, by declared need, the corpus patterns that failed on a case they were never written for in revision 7', () => {
    const reasons = (id: string, idiom: string, pattern: string) => {
      const u = unseen.find((x) => x.case.id === id && x.idiom === idiom)!;
      return isRefusal(u.drawn) ? u.drawn.tried.find((x) => x.pattern === pattern)!.lacks : [];
    };
    const declared = (lacks: string[]) => lacks.length > 0 && lacks.every((l) => !l.startsWith('fails on this case'));
    expect(declared(reasons('U8', 'spatial', 'plants'))).toBe(true);
    expect(declared(reasons('U8', 'kinetic', 'compared'))).toBe(true);
    expect(declared(reasons('U9', 'kinetic', 'cycle'))).toBe(true);
    expect(declared(reasons('U9', 'field', 'flow'))).toBe(true);
    expect(declared(reasons('U10', 'spatial', 'plants'))).toBe(true);
  });
});

/**
 * 2026-11-29: a composition's additions draw only in their statements' phases, and report it
 * (compose.ts). Before, every addition was drawn at every moment of the timeline:
 * - U5 kinetic: the wallet in the car (s2, checkout) stayed into "now"; the cashier and its open ring
 *   (s6, now) were there from the checkout.
 * - U6 kinetic and field: the volcano's dependence on the magma (s4, escape) was drawn from "rise".
 * - U7 kinetic: the move held short of the cabling (s3, now) stayed through "move".
 * After: each is drawn in its phases only. A thing another statement still needs stays: U6's volcano,
 * whose time is open throughout (s7). The bases' own drawing was left for later: since 2026-11-30 U5's
 * felt base ends the checkout and the feeling after the checkout too, and each base reports what it
 * draws beside the additions (temporal-reports.spec.ts).
 */
describe('composition additions keep to their phases (2026-11-29)', () => {
  const unseen = unseenDirections();
  const figure = (id: string, idiom: string) => {
    const u = unseen.find((x) => x.case.id === id && x.idiom === idiom)!;
    if (isRefusal(u.drawn)) throw new Error(`${id} ${idiom} is refused`);
    return u.drawn;
  };
  /** Which of `ids` are drawn at each moment. */
  const drawnAt = (id: string, idiom: string, ats: number[], ids: string[]) =>
    ats.map((at) => {
      const els = figure(id, idiom).compose(at).scene.layers.flatMap((l) => l.elements.map((e) => e.id));
      return ids.filter((x) => els.includes(x));
    });

  it('U5 kinetic: the wallet in the car only at the checkout; the cashier and the open question only now', () => {
    const [checkout, now] = drawnAt('U5', 'kinetic', [0.25, 0.75], ['wallet-added', 's2-place', 'cashier-added', 's6-open', 'me', 'checkout']);
    expect(checkout).toEqual(['wallet-added', 's2-place', 'me', 'checkout']);
    // Since 2026-11-30 the base ends the checkout's plane after the checkout; you stay.
    expect(now).toEqual(['cashier-added', 's6-open', 'me']);
    expect(figure('U5', 'kinetic').shownIn).toEqual({ s1: ['checkout'], s2: ['checkout'], s4: ['checkout'], s6: ['now'] });
  });

  it('U6 kinetic and field: the volcano’s dependence only in escape; the volcano itself, and its open time, throughout', () => {
    for (const [idiom, relation] of [['kinetic', 's4-line'], ['field', 's4-lanes']]) {
      const [rise, escape] = drawnAt('U6', idiom, [0.25, 0.75], ['volcano-added', 's7-open', relation]);
      expect(rise, idiom).toEqual(['volcano-added', 's7-open']);
      expect(escape, idiom).toEqual(['volcano-added', 's7-open', relation]);
      // The base's report (since 2026-11-30): the crack's form, in the kinetic idiom, throughout.
      expect(figure('U6', idiom).shownIn, idiom).toEqual({ ...(idiom === 'kinetic' ? { s6: ['rise', 'escape'] } : {}), s3: ['rise', 'escape'], s4: ['escape'], s7: ['rise', 'escape'] });
    }
  });

  it('U7 kinetic: the move held short of the cabling only now; then the dependency, and the possibilities at the end', () => {
    const [now, move, end] = drawnAt('U7', 'kinetic', [0.25, 0.75, 1], ['s3-held', 's3-boundary', 'depends', 's4-open', 'possible-1', 'possible-2']);
    expect(now).toEqual(['s3-held', 's3-boundary', 's4-open']);
    expect(move).toEqual(['depends', 's4-open']);
    expect(end).toEqual(['depends', 's4-open', 'possible-1', 'possible-2']);
    // The base's own report (s2; since 2026-11-30 also s1, whose place it doesn't draw) carries through; the additions' is beside it.
    expect(figure('U7', 'kinetic').shownIn).toEqual({ s1: [], s2: ['move'], s3: ['now'], s4: ['now', 'move'], s5: ['move'] });
  });
});
