import { Composed, SceneElement, kit, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { representationProblems } from '../../../shared/visual/representation/check';
import { readSource } from '../../../shared/visual/testing/source-files';
import { Cmd, PICTURES, Picture } from '../../../scenes/pictures';
import { PHASES } from '../reuse/reuse';
import { ICON_SOURCE } from '../reuse/icons/icons';
import icons from '../reuse/icons/icons.json';
import { audit } from '../study/pass-c-audit';
import { How, pictureAs } from './asset';
import { ASSETS } from './catalogue';
import { Mode, View, momentsOf, pairPictures, pairsOf, scene } from './compose';
import { P, boundsOf, contours, oneSide, turnOf } from './shape';
import { BUILT_WITH } from './situations';
import { UNSEEN } from './unseen';

const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
const cites = (e: SceneElement): string[] => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : []);
const from = (look: string) => PICTURES[look] ?? ICON_SOURCE(look);

for (const s of [...BUILT_WITH, ...UNSEEN])
  describe(`Lab, things as they are: ${s.id}`, () => {
    const readings = Object.keys(s.meaning.readings);
    const states: Omit<View, 'mode'>[] = [
      ...PHASES.map((p) => ({ phase: p.id, look: null })),
      ...readings.map((look) => ({ phase: 'explore' as const, look })),
      ...(momentsOf(s, ASSETS) > 1 ? [0, 0.5, 1].map((moment) => ({ phase: 'event' as const, look: null, moment })) : []),
    ];

    it('is a well-formed meaning', () => {
      for (const r of Object.values(s.meaning.readings)) expect(representationProblems({ ...s.meaning.rep, elements: [...s.meaning.rep.elements, ...r.elements], statements: [...s.meaning.rep.statements, ...r.statements] })).toEqual([]);
    });

    for (const mode of ['described', 'icons'] as Mode[])
      for (const v of states)
        it(`${mode}, ${v.phase} ${v.look ?? ''} ${v.moment ?? ''}: a valid scene, every id once, all of it inside the frame`, () => {
          const c = scene(s, { ...v, mode }, ASSETS);
          expect(validateScene(c.scene, lookupOf(c))).toEqual([]);
          expect(spacingWarnings(c.scene, lookupOf(c))).toEqual([]);
          const ids = els(c).map((e) => e.id);
          expect(new Set(ids).size).toBe(ids.length);
          for (const e of els(c)) {
            if (e.kind !== 'shape' || e.geometry.type !== 'path') continue;
            expect(e.geometry.d.includes('NaN'), e.id).toBe(false);
            // A rounded box has arcs, whose numbers aren't all points.
            if (e.geometry.d.includes('A')) continue;
            const xs = [...e.geometry.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]));
            for (const x of xs) expect(x >= 24 && x <= 936, `${e.id} at ${x}`).toBe(true);
          }
        });

    it('keeps what happened the same in every state', () => {
      const own = (c: Composed) => JSON.stringify(els(c).filter((e) => cites(e).some((x) => x === 'base:observed' || s.meaning.rep.statements.some((y) => y.id === x && y.commitment === 'reported'))));
      const first = own(scene(s, { phase: 'event', look: null, mode: 'described' }, ASSETS));
      for (const v of states.filter((x) => x.moment === undefined)) {
        const c = scene(s, { ...v, mode: 'described' }, ASSETS);
        expect(own(c)).toBe(first);
      }
    });
  });

describe('Lab, things as they are', () => {
  it('shows every state and time it was built with: the opposite is another picture, with no words', () => {
    for (const p of BUILT_WITH.flatMap(pairsOf)) expect(pairPictures(p, 'described', ASSETS).same, `${p.so.id} ${p.id}`).toBe(false);
  });

  it('is what today’s engine can’t: with no words, these are the same picture as their opposite', () => {
    const same = (mode: Mode) => BUILT_WITH.flatMap(pairsOf).filter((p) => pairPictures(p, mode, ASSETS).same).map((p) => `${p.so.id} ${p.id}`);
    expect(same('today')).toEqual(['clock r3', 'clock b2', 'clock h2', 'clock m2', 'sink c2']);
    expect(same('icons')).toEqual(['clock r3', 'clock h2']);
  });

  it('takes its body from anywhere: a clock drawn by hand stands where the icon’s does', () => {
    const r = 0.5 * 0.5523;
    const face: Cmd[] = [['M', -0.5, -0.5], ['C', -0.5, -0.5 - r, -r, -1, 0, -1], ['C', r, -1, 0.5, -0.5 - r, 0.5, -0.5], ['C', 0.5, -0.5 + r, r, 0, 0, 0], ['C', -r, 0, -0.5, -0.5 + r, -0.5, -0.5], ['Z']];
    const drawn: Picture = { size: ICON_SOURCE('clock')!.size, h: 1, plain: true, shapes: [{ d: face, as: 'body' }] };
    const [a, b] = [ASSETS, { ...ASSETS, clock: { ...ASSETS['clock'], body: drawn } }].map((assets) => els(scene(BUILT_WITH[0], { phase: 'explore', look: 'hands-stuck', mode: 'described' }, assets)));
    expect(b.map((e) => e.id)).toEqual(a.map((e) => e.id));
    const hands = (xs: SceneElement[]) => JSON.stringify(xs.filter((e) => /^m0\.clock-[1-9]/.test(e.id)));
    expect(hands(b)).toBe(hands(a));
  });

  it('draws any icon part full, broken, turned and held, and none of them as any other', () => {
    const ways: How[] = [{}, { level: 0 }, { level: 0.5 }, { level: 1 }, { apart: 1 }, { turned: 90 }, { place: { at: 0.6, from: 0 } }, { place: { held: true } }, { place: { going: true } }, { gone: true }];
    for (const look of [...Object.keys(icons.icons), ...Object.keys(PICTURES)]) {
      const drawn = ways.map((how) => pictureAs(look, how, from, ASSETS)!);
      for (const p of drawn) {
        expect(p.size > 0 && p.h > 0 && JSON.stringify(p).indexOf('null') < 0, look).toBe(true);
        for (const s of p.shapes) for (const [, ...v] of s.d) expect(v.every(Number.isFinite), look).toBe(true);
      }
      // A thing drawn in lines alone has no inside to fill.
      const lines = !from(look)!.shapes.some((s) => s.as !== 'line' && s.as !== 'ink');
      const seen = drawn.map((p) => JSON.stringify(p.shapes));
      if (!lines) expect(new Set(seen).size, look).toBe(ways.length);
    }
  });

  it('cuts an outline in two and loses none of it', () => {
    const size = (cs: { pts: readonly P[] }[]) => cs.reduce((n, c) => n + turnOf(c.pts), 0);
    for (const look of [...Object.keys(icons.icons), 'bowl', 'oven']) {
      for (const { d } of from(look)!.shapes) {
        const cs = contours(d).filter((c) => c.closed);
        if (!cs.length) continue;
        const b = boundsOf(cs);
        for (const [angle, deep, at] of [[0, 0, 0.37], [-0.25, 0.05, 0.52], [-1.15, 0.05, 0.48]]) {
          const cut = { at: [b.x0 + (b.x1 - b.x0) * at, b.y0 + (b.y1 - b.y0) * at] as P, angle, wide: 0.28, deep };
          const [one, two] = [size(oneSide(cs, cut, 1)), size(oneSide(cs, cut, -1))];
          expect(Math.abs(one + two - size(cs)) / Math.abs(size(cs)), `${look} ${angle}`).toBeLessThan(0.02);
        }
      }
    }
  });

  it('knows no situation and no thing: no id or look of one is in the rules, and no domain word', async () => {
    const files = Object.fromEntries(await Promise.all(['shape.ts', 'asset.ts', 'compose.ts'].map(async (f) => [f, await readSource(`src/app/pages/lab/states/${f}`)] as const)));
    const words = BUILT_WITH.flatMap((s) => [...Object.keys(s.how), ...s.meaning.rep.elements.map((e) => e.id), ...Object.values(s.meaning.readings).flatMap((r) => [...r.elements.map((e) => e.id), ...Object.values(r.looks ?? {})]), ...Object.values(s.meaning.looks), ...Object.keys(s.meaning.readings)]);
    for (const [file, src] of Object.entries(files)) for (const w of [...words, ...Object.keys(ASSETS)]) expect(src.includes(`'${w}'`), `${file}: '${w}'`).toBe(false);
    // A thing's body, and other things, are said of any of them.
    const known = new Set(['body', 'others', 'own', 'side', 'behind', 'above', 'within', 'front', 'other', 'left', 'right', 'room', 'form', 'absent', 'cause']);
    expect(audit(files).filter((h) => !known.has(h.word)).map((h) => `${h.file} ${h.line} ${h.word}: ${h.text}`)).toEqual([]);
  });
});
