import { Composed, SceneElement, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { changeMovers, changeProblems } from '../../../shared/visual/motion/plan-motion';
import { ART_SETS, usePrepared } from './prepared';
import { composeStage } from './stage';
import { scenarios } from './scenarios';

/**
 * Visual Lab, Milestone A (2026-11-30): the stage's rules, checked on every scene of both scenarios
 * (CS3's unanswered message, and a project release that slipped).
 */
describe('Lab: the stage for what happened and what might explain it', () => {
  const all = scenarios();
  const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const draw = (s: (typeof all)[number], focus: string, shown = s.spec.possibilities.map((p) => p.id)) => composeStage(s.spec, { shown, focus }, s.words, 'alt');

  for (const s of all)
    it(`${s.name}: every possibility is a valid scene, with no spacing warnings`, () => {
      for (const p of s.spec.possibilities) {
        const c = draw(s, p.id);
        expect(validateScene(c.scene, lookupOf(c)), p.id).toEqual([]);
        expect(spacingWarnings(c.scene, lookupOf(c)), p.id).toEqual([]);
      }
    });

  for (const s of all)
    it(`${s.name}: what happened never changes, and only one possibility is drawn at a time, inside the possible frame`, () => {
      const ids = s.spec.possibilities.map((p) => p.id);
      const observed = (c: Composed) => els(c).filter((e) => !ids.some((id) => e.id.startsWith(`${id}:`)) && !e.id.startsWith('mark'));
      const first = observed(draw(s, ids[0]));
      for (const id of ids) {
        const c = draw(s, id);
        expect(observed(c)).toEqual(first);
        const drawn = new Set(els(c).filter((e) => e.id.includes(':')).map((e) => e.id.split(':')[0]));
        expect([...drawn]).toEqual([id]);
        // Inside the possible frame (x 496–936): never over what happened.
        for (const e of els(c).filter((x) => x.id.startsWith(`${id}:`) && x.kind === 'shape' && x.geometry.type === 'rect'))
          if (e.kind === 'shape' && e.geometry.type === 'rect') expect(e.geometry.x, e.id).toBeGreaterThanOrEqual(496);
      }
    });

  for (const s of all)
    it(`${s.name}: looking at another possibility is one change within the motion budget`, () => {
      const ids = s.spec.possibilities.map((p) => p.id);
      for (let k = 1; k < ids.length; k++) {
        const before = draw(s, ids[k - 1]).scene;
        const after = draw(s, ids[k]).scene;
        expect(changeProblems(before, after), `${ids[k - 1]} → ${ids[k]}`).toEqual([]);
        expect(changeMovers(before, after).length).toBeLessThanOrEqual(3);
      }
    });

  it('composes two unrelated situations with one stage and shared objects, not one diagram with new labels', () => {
    const [chat, release] = all;
    const kinds = (s: (typeof all)[number]) => new Set(s.spec.possibilities.flatMap((p) => els(draw(s, p.id)).filter((e) => e.id.startsWith(`${p.id}:`)).map((e) => e.id.split(':')[1].replace(/-\d+$/, '').split('-')[0])));
    // Both draw people; each also draws things the other doesn't (a phone and a message; a board, a parcel, a bar).
    expect(kinds(chat).has('them')).toBe(true);
    expect([...kinds(release)].some((k) => ['lead', 'member', 'waiting', 'tester'].includes(k))).toBe(true);
    expect(kinds(chat).has('their')).toBe(true);
    expect(['board', 'delivery', 'check'].every((k) => kinds(release).has(k))).toBe(true);
    // And what happened is a different scene: a phone in one, a calendar in the other.
    expect(els(draw(chat, 'busy')).some((e) => e.id === 'phone-body')).toBe(true);
    expect(els(draw(release, 'scope')).some((e) => e.id === 'calendar-page')).toBe(true);
  });

  it('marks how many possibilities are in view, every one the same, and rings the one shown', () => {
    const s = all[0];
    const c = draw(s, 'busy', ['dont_want', 'busy', 'forgot']);
    const marks = els(c).filter((e) => e.id.startsWith('mark-') && e.id !== 'mark-ring');
    expect(marks.map((e) => e.id)).toEqual(['mark-dont_want', 'mark-busy', 'mark-forgot']);
    expect(new Set(marks.map((e) => (e.kind === 'shape' && e.geometry.type === 'circle' ? e.geometry.r : 0))).size).toBe(1);
    expect(els(c).some((e) => e.id === 'mark-ring')).toBe(true);
  });

  for (const set of ART_SETS)
  describe(`with prepared art in place of the drawn objects: ${set.name}`, () => {
    beforeAll(() => usePrepared(set));
    afterAll(() => usePrepared(undefined));

    it('keeps every scene valid, with no spacing warnings, whichever candidate of each subject is looked at', () => {
      for (const [key, list] of Object.entries(set.subjects))
        for (let k = 0; k < (list?.length ?? 0); k++) {
          usePrepared(set, { [key]: k });
          for (const s of all)
            for (const p of s.spec.possibilities) {
              const c = draw(s, p.id);
              expect(validateScene(c.scene, lookupOf(c)), `${key} ${k + 1}, ${p.id}`).toEqual([]);
              expect(spacingWarnings(c.scene, lookupOf(c)), `${key} ${k + 1}, ${p.id}`).toEqual([]);
            }
        }
      usePrepared(set);
      // Every candidate of every subject, in every scene of both situations: longer than the default.
    }, 120_000);

    it('draws someone not yet known as a silhouette in the tentative dash alone, never in the shaded tones', () => {
      const [chat, release] = all;
      const open = [...els(draw(chat, 'unnamed')).filter((e) => e.id.startsWith('unnamed:someone')), ...els(draw(release, 'absence')).filter((e) => e.id.startsWith('absence:member-2'))];
      expect(open.length).toBeGreaterThan(0);
      for (const e of open) expect(e.kind === 'shape' && e.style, e.id).toMatchObject({ line: 'fine', dash: 'tentative' });
      for (const e of open) expect(e.kind === 'shape' && e.style.material, e.id).toBeUndefined();
    });

    for (const s of all)
      it(`${s.name}: what happened is the same whichever possibility is looked at`, () => {
        const ids = s.spec.possibilities.map((p) => p.id);
        const observed = (id: string) => els(draw(s, id)).filter((e) => !ids.some((x) => e.id.startsWith(`${x}:`)) && !e.id.startsWith('mark'));
        for (const id of ids) expect(observed(id)).toEqual(observed(ids[0]));
      });

    for (const s of all)
      it(`${s.name}: every possibility is still a valid scene, with no spacing warnings, and changes within the motion budget`, () => {
        const ids = s.spec.possibilities.map((p) => p.id);
        for (const [k, id] of ids.entries()) {
          const c = draw(s, id);
          expect(validateScene(c.scene, lookupOf(c)), id).toEqual([]);
          expect(spacingWarnings(c.scene, lookupOf(c)), id).toEqual([]);
          if (k) {
            const before = draw(s, ids[k - 1]).scene;
            expect(changeProblems(before, c.scene), id).toEqual([]);
            expect(changeMovers(before, c.scene).length).toBeLessThanOrEqual(3);
          }
        }
      });
  });
});
