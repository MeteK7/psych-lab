import tracer from 'imagetracerjs';

import { composeScene, lookupOf, validateScene } from '../../../shared/visual';
import { PREPARED, person } from '../../../scenes/objects';
import { OUTLINE_OPTIONS, Pixels, TRACE_OPTIONS, TRACE_PALETTE, TraceData, VectorAsset, anchorAt, footOf, fromTrace, outlineFromTrace, placeAsset, reachOf, screenOf, toneTable, transformPath } from '../../../scenes/vector-asset';

/**
 * Prepared artwork as vector parts (2026-11-30): a picture traced into the three tones, placed in a
 * scene in the `shaded` material, following the theme. The picture here is drawn by the test: no
 * model, no network.
 */
describe('Lab: prepared artwork as vector parts', () => {
  /** A 60 × 80 picture on the white ground: a dark body, a mid band across it, a light patch. */
  function picture(): { width: number; height: number; data: Uint8ClampedArray } {
    const [w, h] = [60, 80];
    const data = new Uint8ClampedArray(w * h * 4);
    const put = (x: number, y: number, c: (typeof TRACE_PALETTE)[number]) => data.set([c.r, c.g, c.b, 255], (y * w + x) * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const body = x >= 15 && x < 45 && y >= 10 && y < 76;
        const band = body && y >= 30 && y < 40;
        const patch = body && x >= 20 && x < 28 && y >= 50 && y < 60;
        put(x, y, patch ? TRACE_PALETTE[2] : band ? TRACE_PALETTE[1] : body ? TRACE_PALETTE[0] : TRACE_PALETTE[3]);
      }
    return { width: w, height: h, data };
  }

  const traced = (): VectorAsset =>
    fromTrace(tracer.imagedataToTracedata(picture(), TRACE_OPTIONS) as TraceData, {
      id: 'test.figure',
      version: 1,
      anchors: { foot: [30, 76] },
      origin: { kind: 'authored', author: 'this test' },
      rights: 'Project-owned',
      status: 'draft',
    });

  it('traces a picture in the three tones into one part per tone, lightest first, leaving the ground out', () => {
    const a = traced();
    expect([a.width, a.height]).toEqual([60, 80]);
    expect(a.parts.map((p) => p.tone)).toEqual(['lit', 'base', 'shade']);
    for (const p of a.parts) expect(p.d).toMatch(/^M[\d.]+ [\d.]+[LQ]/);
  });

  it('places it by an anchor, scaled and mirrored, as shaded parts in a role’s colours, and the scene is valid', () => {
    const a = traced();
    const els = placeAsset(a, 'figure', [200, 300], 'foot', 132, 'context', ['test'], 'A traced figure.');
    expect(els).toHaveLength(3);
    for (const e of els) expect(e.kind === 'shape' && e.style).toMatchObject({ role: 'context', material: 'shaded' });
    const c = composeScene({ id: 'test.asset', version: 1, theme: 'cognitive', size: { width: 400, height: 320 }, layers: [{ id: 'forms', plane: 'subject', elements: els }], alt: 'A traced figure.' });
    expect(validateScene(c.scene, lookupOf(c))).toEqual([]);
  });

  it('moves and scales path data exactly: the anchor lands where asked, mirrored about it', () => {
    expect(transformPath('M30 76L40 60Q10 20 30 10Z', 2, 2, 170, 148)).toBe('M230 300L250 268Q190 188 230 168Z');
    expect(transformPath('M30 76L40 60Z', 2, -2, 260, 148)).toBe('M200 300L180 268Z');
  });

  it('is used in place of the drawn person when prepared art for that pose is there', () => {
    const drawn = person('p', 100, 200, 'standing', 1, ['t'], 'A person.');
    expect(drawn.some((e) => e.id === 'p-figure')).toBe(true);
    PREPARED['person-standing'] = traced();
    try {
      const prepared = person('p', 100, 200, 'standing', 1, ['t'], 'A person.');
      expect(prepared.map((e) => e.id)).toEqual(['p-0', 'p-1', 'p-2']);
      // Open (not yet known), without a silhouette: the drawn outline.
      expect(person('q', 100, 200, 'standing', 1, ['t'], 'Not yet known.', true).some((e) => e.id === 'q-figure')).toBe(true);
      // With one: the silhouette alone, in the tentative dash.
      PREPARED['person-standing'] = { ...traced(), outline: outlineFromTrace(tracer.imagedataToTracedata(picture(), OUTLINE_OPTIONS) as TraceData) };
      const open = person('q', 100, 200, 'standing', 1, ['t'], 'Not yet known.', true);
      expect(open.map((e) => e.id)).toEqual(['q-outline']);
      expect(open[0].kind === 'shape' && open[0].style).toEqual({ role: 'context', line: 'fine', dash: 'tentative' });
    } finally {
      delete PREPARED['person-standing'];
    }
  });

  /** A picture with one region in a grey between two asked ones, and grain on it, as a generated picture has. */
  function grainy(): Pixels {
    const [w, h] = [40, 40];
    const data = new Uint8ClampedArray(w * h * 4);
    let seed = 7;
    const noise = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 24;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const inside = x >= 8 && x < 32 && y >= 4 && y < 36;
        const v = inside ? 165 + noise() : 255;
        data.set([v, v, v, 255], (y * w + x) * 4);
      }
    return { width: w, height: h, data };
  }

  it('maps a picture’s own greys to the tones as wholes: a grey between two asked ones, with grain, becomes one tone', () => {
    const px = grainy();
    const table = toneTable(px);
    const inside = new Set<number>();
    for (let y = 4; y < 36; y++)
      for (let x = 8; x < 32; x++) {
        const i = (y * px.width + x) * 4;
        inside.add(table[Math.round((px.data[i] + px.data[i + 1] + px.data[i + 2]) / 3)]);
      }
    expect(inside.size).toBe(1);
    expect(table[255]).toBe(255);
  });

  it('keeps a picture’s own dark, mid and light when it was drawn lighter than asked (nothing in the shade)', () => {
    // The pilot's holding figure: greys 90, 128, 151 and 211 on white, in bands.
    const [w, h] = [40, 40];
    const data = new Uint8ClampedArray(w * h * 4).fill(255);
    const greys = [90, 128, 151, 211];
    for (let y = 0; y < 32; y++) for (let x = 4; x < 36; x++) data.set([greys[y >> 3], greys[y >> 3], greys[y >> 3], 255], (y * w + x) * 4);
    const table = toneTable({ width: w, height: h, data });
    expect(greys.map((g) => table[g])).toEqual([48, 128, 128, 200]);
  });

  it('finds where a picture stands, how far its raised hand reaches, and its screen', () => {
    // A figure 10 wide, 60 tall, standing on y 69, an arm raised forward at y 20–23 to x 44, and a light screen on it.
    const [w, h] = [60, 72];
    const data = new Uint8ClampedArray(w * h * 4).fill(255);
    const put = (x: number, y: number, v: number) => data.set([v, v, v, 255], (y * w + x) * 4);
    for (let y = 10; y < 70; y++) for (let x = 20; x < 30; x++) put(x, y, 60);
    for (let y = 20; y < 24; y++) for (let x = 30; x <= 44; x++) put(x, y, 60);
    for (let y = 40; y < 60; y++) for (let x = 22; x < 28; x++) put(x, y, 205);
    const px = { width: w, height: h, data };
    expect(footOf(px)).toEqual([32, 69]);
    expect(reachOf(px)).toEqual([44, 21.5]);
    expect(screenOf(px)).toBeUndefined(); // 6 × 20 is under a tenth of the 25 × 60 box.
    for (let y = 30; y < 66; y++) for (let x = 21; x < 29; x++) put(x, y, 205);
    expect(screenOf(px)).toEqual({ tl: [21, 30], br: [28, 65] });
  });

  it('says where an anchor lands once placed, as placeAsset places it', () => {
    const a = { ...traced(), anchors: { foot: [30, 76] as [number, number], reach: [44, 21] as [number, number] } };
    // The traced figure is 66 tall (10–76): placed 132 tall, scale 2, foot at (200, 300).
    expect(anchorAt(a, 'reach', [200, 300], 'foot', 132)).toEqual([228, 190]);
    expect(anchorAt(a, 'reach', [200, 300], 'foot', 132, true)).toEqual([172, 190]);
    expect(anchorAt(a, 'hand', [200, 300], 'foot', 132)).toBeUndefined();
  });
});
