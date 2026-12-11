import type { Cmd } from '../../../scenes/pictures';

/**
 * Outlines as points, so that any of them can be filled part way or cut in two, whoever drew it
 * (hybrid assets, 2026-12-11, Lab only). Nothing here knows what an outline is of.
 */
export type P = readonly [number, number];
export interface Contour {
  pts: P[];
  closed: boolean;
}

/** A path's outlines, its curves as short straight lines. */
export function contours(d: readonly Cmd[]): Contour[] {
  const out: Contour[] = [];
  let pts: P[] = [];
  const end = (closed: boolean) => {
    if (pts.length > 1) out.push({ pts, closed });
    pts = [];
  };
  for (const [c, ...v] of d) {
    if (c === 'Z') end(true);
    else if (c === 'M') {
      end(false);
      pts = [[v[0], v[1]]];
    } else if (c === 'L') pts.push([v[0], v[1]]);
    else {
      const [x0, y0] = pts[pts.length - 1];
      for (let i = 1; i <= 12; i++) {
        const [t, s] = [i / 12, 1 - i / 12];
        const at = (a: number, b: number, e: number, f: number) => s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * e + t * t * t * f;
        pts.push([at(x0, v[0], v[2], v[4]), at(y0, v[1], v[3], v[5])]);
      }
    }
  }
  end(false);
  return out;
}

export const toPath = (cs: readonly Contour[]): Cmd[] => cs.flatMap(({ pts, closed }) => [...pts.map(([x, y], i): Cmd => [i ? 'L' : 'M', x, y]), ...(closed ? [['Z'] as Cmd] : [])]);

export const moved = (d: readonly Cmd[], f: (p: P) => P): Cmd[] =>
  d.map(([c, ...v]): Cmd => {
    const out: number[] = [];
    for (let i = 0; i < v.length; i += 2) out.push(...f([v[i], v[i + 1]]));
    return [c, ...out];
  });

/** Twice the area, with its sign: which way round the outline goes. */
export const turnOf = (pts: readonly P[]): number => pts.reduce((n, [x, y], i) => n + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0);

export function boundsOf(cs: readonly Contour[]): { x0: number; y0: number; x1: number; y1: number } {
  const all = cs.flatMap((c) => c.pts);
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Its outer edges alone, without the holes in it. */
export function outer(cs: readonly Contour[]): Contour[] {
  const closed = cs.filter((c) => c.closed);
  const largest = closed.reduce<Contour | undefined>((a, c) => (!a || Math.abs(turnOf(c.pts)) > Math.abs(turnOf(a.pts)) ? c : a), undefined);
  return largest ? closed.filter((c) => Math.sign(turnOf(c.pts)) === Math.sign(turnOf(largest.pts))) : [];
}

/** Its separate pieces, each an outer edge with the holes in it; open lines together, as one. */
export function piecesOf(cs: readonly Contour[]): Contour[][] {
  const edges = outer(cs);
  const within = (a: Contour, b: Contour) => {
    const [x, y] = [boundsOf([a]), boundsOf([b])];
    return x.x0 >= y.x0 && x.x1 <= y.x1 && x.y0 >= y.y0 && x.y1 <= y.y1;
  };
  const holes = cs.filter((c) => c.closed && !edges.includes(c));
  const lines = cs.filter((c) => !c.closed);
  return [...edges.map((e) => [e, ...holes.filter((h) => edges.find((x) => within(h, x)) === e)]), ...(lines.length ? [lines] : [])];
}

/** What a thing would be filled in: itself when it is solid, the space in it when it is drawn as a rim. */
export function roomIn(cs: readonly Contour[]): Contour[] {
  const edges = outer(cs);
  const holes = cs.filter((c) => c.closed && !edges.includes(c));
  const size = (xs: readonly Contour[]) => xs.reduce((n, c) => n + Math.abs(turnOf(c.pts)), 0);
  return size(holes) > 0.3 * size(edges) ? holes : edges;
}

/** A line to cut along: through a point, at an angle, straight or in teeth. */
export interface Cut {
  at: P;
  angle: number;
  wide?: number;
  deep?: number;
}

/** What is on one side of the cut (1: past it, downwards for a level cut; -1: the other side). */
export function oneSide(cs: readonly Contour[], cut: Cut, side: 1 | -1): Contour[] {
  const [c, s] = [Math.cos(cut.angle), Math.sin(cut.angle)];
  const wide = cut.wide ?? 1;
  const tooth = (u: number) => {
    const f = u / wide - Math.floor(u / wide);
    return (cut.deep ?? 0) * (f < 0.5 ? 4 * f - 1 : 3 - 4 * f);
  };
  // In the cut's own terms: how far along it, and how far past it (made straight).
  const into = ([x, y]: P): P => {
    const [dx, dy] = [x - cut.at[0], y - cut.at[1]];
    const u = dx * c + dy * s;
    return [u, ((dy * c - dx * s - tooth(u)) * side) || 1e-9];
  };
  const back = ([u, w]: P): P => {
    const v = w * side + tooth(u);
    return [cut.at[0] + u * c - v * s, cut.at[1] + u * s + v * c];
  };
  const crossing = (a: P, b: P): P => [a[0] + ((b[0] - a[0]) * a[1]) / (a[1] - b[1]), 0];
  /** Along the cut: the tips of its teeth on the way. */
  const along = (from: number, to: number): P[] => {
    if (!cut.deep) return [];
    const half = wide / 2;
    const out: P[] = [];
    for (let k = Math.ceil(Math.min(from, to) / half); k * half < Math.max(from, to); k++) out.push([k * half, 0]);
    return from < to ? out : out.reverse();
  };
  const fine = ({ pts, closed }: Contour): P[] => {
    if (!cut.deep) return pts;
    const out: P[] = [];
    pts.forEach((p, i) => {
      out.push(p);
      const q = pts[i + 1] ?? (closed ? pts[0] : undefined);
      const n = q ? Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.02) : 0;
      for (let k = 1; q && k <= n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / (n + 1), p[1] + ((q[1] - p[1]) * k) / (n + 1)]);
    });
    return out;
  };

  const out: Contour[] = [];
  const chains: P[][] = [];
  for (const contour of cs) {
    const pts = fine(contour).map(into);
    const n = pts.length;
    const inside = pts.map((p) => p[1] > 0);
    if (!contour.closed) {
      let run: P[] = [];
      pts.forEach((p, i) => {
        if (i && inside[i] !== inside[i - 1]) run.push(crossing(pts[i - 1], p));
        if (inside[i]) run.push(p);
        if ((!inside[i] || i === n - 1) && run.length) {
          if (run.length > 1) out.push({ pts: run.map(back), closed: false });
          run = [];
        }
      });
      continue;
    }
    if (inside.every(Boolean)) out.push({ pts: pts.map(back), closed: true });
    const start = inside.findIndex((x, i) => x && !inside[(i + n - 1) % n]);
    if (start < 0) continue;
    for (let i = 0; i < n; i++) {
      const k = (start + i) % n;
      const before = (k + n - 1) % n;
      if (inside[k] && !inside[before]) chains.push([crossing(pts[before], pts[k])]);
      if (inside[k]) chains[chains.length - 1].push(pts[k]);
      if (inside[k] && !inside[(k + 1) % n]) chains[chains.length - 1].push(crossing(pts[k], pts[(k + 1) % n]));
    }
  }
  // Where the cut goes in and comes out, in order along it: each pair is joined along the cut.
  const ends = chains.flatMap((chain, i) => [{ chain: i, start: true, u: chain[0][0] }, { chain: i, start: false, u: chain[chain.length - 1][0] }]).sort((a, b) => a.u - b.u);
  const next = chains.map((_, i) => i);
  for (let k = 0; k + 1 < ends.length; k += 2) {
    const [a, b] = [ends[k], ends[k + 1]];
    if (a.start !== b.start) next[(a.start ? b : a).chain] = (a.start ? a : b).chain;
  }
  const done = new Set<number>();
  chains.forEach((_, first) => {
    const pts: P[] = [];
    for (let i = first; !done.has(i); i = next[i]) {
      done.add(i);
      const to = chains[next[i]][0];
      const from = chains[i][chains[i].length - 1];
      pts.push(...chains[i], ...along(from[0], to[0]));
    }
    if (pts.length > 2) out.push({ pts: pts.map(back), closed: true });
  });
  return out;
}
