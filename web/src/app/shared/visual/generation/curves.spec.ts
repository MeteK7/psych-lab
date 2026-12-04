import { pathBounds, tightPathBounds } from './curves';

// A gradient's box (M6 parity): the canvas backend fills a gradient across the box the pipeline gives
// it, and SVG across the shape's own tight box, so the two must be the same box.
describe('tight path bounds', () => {
  const near = (a: { x: number; y: number; width: number; height: number } | null, b: { x: number; y: number; width: number; height: number }) => {
    expect(a).not.toBeNull();
    for (const k of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(a![k] - b[k]), k).toBeLessThan(0.01);
  };

  it('gives a rounded rectangle its own box, where the layout box counts each corner’s radius again', () => {
    const d = 'M10 0L90 0A10 10 0 0 1 100 10L100 50A10 10 0 0 1 90 60L10 60A10 10 0 0 1 0 50L0 10A10 10 0 0 1 10 0Z';
    near(tightPathBounds(d), { x: 0, y: 0, width: 100, height: 60 });
    expect(pathBounds(d)!.width).toBeGreaterThan(100);
  });

  it('follows an arc around its whole sweep, and a curve without its control points', () => {
    near(tightPathBounds('M40 50A10 10 0 1 1 60 50A10 10 0 1 1 40 50Z'), { x: 40, y: 40, width: 20, height: 20 });
    const curve = tightPathBounds('M0 0C0 40 100 40 100 0')!;
    expect(curve.height).toBeCloseTo(30, 1);
  });
});
