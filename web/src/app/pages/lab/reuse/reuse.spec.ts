import { ASKS, COMMITMENTS, Composed, PREDICATES, SceneElement, kit, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { changeMovers, changeProblems } from '../../../shared/visual/motion/plan-motion';
import { representationProblems } from '../../../shared/visual/representation/check';
import { readSource } from '../../../shared/visual/testing/source-files';
import { InPlacePhase, depictEvent } from '../../../scenes/in-place';
import { withPictures } from '../../../scenes/pictures';
import { audit } from '../study/pass-c-audit';
import { ICON_SOURCE } from './icons/icons';
import { PHASES, SITUATIONS, explanations, gaps, picture } from './reuse';

/**
 * Engine Stage 2 (2026-12-10): situations from outside psychology, drawn by CS3's composer from their
 * meaning alone. CS3's own pictures staying the same is checked in `scenes/cs3/scene-data.spec.ts`.
 */
const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
const cites = (e: SceneElement): string[] => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : []);

for (const { id, meaning: m } of SITUATIONS)
  describe(`Lab: ${id}, in CS3’s scene`, () => {
    const states: [InPlacePhase, string | null][] = [...PHASES.map((p): [InPlacePhase, null] => [p.id, null]), ...explanations(m).map((r): [InPlacePhase, string] => ['explore', r])];

    it('is a well-formed meaning, with each explanation joined to it', () => {
      for (const r of Object.values(m.readings)) expect(representationProblems({ ...m.rep, elements: [...m.rep.elements, ...r.elements], statements: [...m.rep.statements, ...r.statements] })).toEqual([]);
    });

    for (const [phase, look] of states)
      it(`${phase} ${look ?? ''}: a valid scene, nothing too close, all of it inside the frame`, () => {
        const c = picture(m, phase, look);
        expect(validateScene(c.scene, lookupOf(c))).toEqual([]);
        expect(spacingWarnings(c.scene, lookupOf(c))).toEqual([]);
        for (const e of els(c)) {
          if (e.kind !== 'shape') continue;
          const g = e.geometry;
          const xs = g.type === 'rect' ? [g.x, g.x + g.width] : g.type === 'line' ? [g.x1, g.x2] : g.type === 'circle' ? [g.cx - g.r, g.cx + g.r] : [];
          for (const x of xs) expect(x >= 24 && x <= 936, `${e.id} at ${x}`).toBe(true);
        }
      });

    it('keeps what happened the same in every state', () => {
      const ids = new Set(withPictures(ICON_SOURCE, () => depictEvent(m)).els.map((e) => e.id));
      expect(ids.size).toBeGreaterThan(0);
      const event = (c: Composed) => JSON.stringify(els(c).filter((e) => ids.has(e.id)));
      for (const [phase, look] of states) expect(event(picture(m, phase, look)), `${phase} ${look}`).toBe(event(picture(m, 'event', null)));
    });

    it('shows no explanation but the one looked at, drawn from its own statements only', () => {
      for (const [phase, look] of states) {
        const added = els(picture(m, phase, look)).filter((e) => e.id.includes(':') && !e.id.endsWith(':caption'));
        if (!look) expect(added, phase).toEqual([]);
        else {
          expect(added.length, look).toBeGreaterThan(0);
          const own = new Set([look, 'base:possible', ...m.readings[look].statements.map((s) => s.id)]);
          for (const e of added) for (const c of cites(e)) expect(own.has(c), `${look}: ${e.id} cites ${c}`).toBe(true);
        }
      }
    });

    it('draws no two explanations the same, and moves from one to the next as one change', () => {
      const strip = (e: SceneElement) => JSON.stringify({ ...e, id: '', purpose: undefined, enter: undefined, exit: undefined, names: undefined });
      const ids = explanations(m);
      expect(new Set(ids.map((r) => els(picture(m, 'explore', r)).filter((e) => e.id.startsWith(`${r}:`)).map(strip).join())).size).toBe(ids.length);
      for (let k = 1; k < ids.length; k++) {
        const [a, b] = [picture(m, 'explore', ids[k - 1]).scene, picture(m, 'explore', ids[k]).scene];
        expect(changeProblems(a, b), ids[k]).toEqual([]);
        expect(changeMovers(a, b).length).toBeLessThanOrEqual(3);
      }
    });
  });

describe('Lab: what CS3’s scene can’t draw of other situations', () => {
  const of = (id: string) => gaps(SITUATIONS.find((s) => s.id === id)!.meaning).map((g) => g.what.split(' ')[0]);

  it('is nothing, for the release scenario', () => {
    expect(of('release')).toEqual([]);
  });

  it('is nothing, for the situations the arrangement rules were written with', () => {
    for (const id of ['bicycle', 'ice', 'sink']) expect(of(id), id).toEqual([]);
  });

  it('is reported, for the clock, the icon trial’s test: an hour passing between two looks', () => {
    expect(of('clock')).toEqual(['precedes']);
  });

  it('is reported, for the plant: its roots being part of it', () => {
    expect(of('plant')).toEqual(['part-of']);
  });
});

describe('Lab: the rules', () => {
  it('know no situation: no id of one is in the code, and no domain word', async () => {
    const files = { 'own-scene.ts': await readSource('src/app/scenes/own-scene.ts'), 'arrange.ts': await readSource('src/app/scenes/arrange.ts'), 'in-place.ts': await readSource('src/app/scenes/in-place.ts') };
    const ids = SITUATIONS.flatMap(({ meaning: m }) => [m.id, ...m.rep.elements.map((e) => e.id), ...Object.values(m.readings).flatMap((r) => r.elements.map((e) => e.id)), ...Object.keys(m.readings)]);
    // The viewer's own presence is every situation's. A look's word (a desk), or a way a thing can be (warm), is one the rules may know.
    const looks = SITUATIONS.flatMap(({ meaning: m }) => [...Object.values(m.looks), ...Object.values(m.readings).flatMap((r) => [...Object.values(r.looks ?? {}), ...r.statements.flatMap((s) => (s.say.p === 'form' ? [s.say.feature] : []))])]);
    for (const [file, src] of Object.entries(files)) for (const id of ids.filter((x) => x !== 'own' && !looks.includes(x))) expect(src.includes(`'${id}'`), `${file}: '${id}'`).toBe(false);
    const vocabulary = new Set<string>([...COMMITMENTS, ...ASKS, ...Object.keys(PREDICATES), 'own', 'side', 'behind', 'above', 'within', 'front', 'other', 'left', 'right', 'room', 'meeting', 'land']);
    expect(audit(files).filter((h) => !vocabulary.has(h.word)).map((h) => `${h.file} ${h.line} ${h.word}: ${h.text}`)).toEqual([]);
  });
});
