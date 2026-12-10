import { SceneElement, StyleRef, kit } from '../shared/visual';
import { STYLE } from './objects';

/**
 * Pictures of everyday things, by look (2026-12-10): each a few simple shapes in its own units, one unit
 * wide and standing at (0, 0). Kept as points, so how a thing is (lying, slipped) can be drawn for any of
 * them by moving its points, never by a second picture. A look with no picture here gets a named card.
 */
export type Point = readonly [number, number];
export type Cmd = readonly ['M' | 'L' | 'C' | 'Z', ...number[]];
/** What a shape is drawn as: a body, the standout, what is behind, a line of the thing itself, a fine line. */
type Ink = 'body' | 'key' | 'plane' | 'screen' | 'line' | 'ink';

export interface Picture {
  shapes: readonly { d: readonly Cmd[]; as: Ink }[];
  /** How wide it is drawn, unless there is less room, and how tall for its width. */
  size: number;
  h: number;
  /** Flat, as seen from the side: on its side it lies flat, rather than turned over. */
  thin?: boolean;
  /** Things go in it: where they show, and the shape what has spread in it takes. */
  inside?: { rim: number; spread: readonly Cmd[] };
  /** Things stand on it, this high up. */
  top?: number;
  /** Things are within it. */
  room?: boolean;
  /** It stands this far off the ground, or is in the air. */
  raised?: number;
  /** From elsewhere (withPictures): only a shape and a size, so where it goes comes from what is said of it. */
  plain?: boolean;
}

const poly = (pts: readonly Point[], closed = true): Cmd[] => [...pts.map(([x, y], i): Cmd => [i ? 'L' : 'M', x, y]), ...(closed ? ([['Z']] as Cmd[]) : [])];
const rect = (x0: number, y0: number, x1: number, y1: number) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
/** An ellipse as curves, so it can be moved and turned like any other points. */
const round = (cx: number, cy: number, rx: number, ry = rx): Cmd[] => {
  const [a, b] = [rx * 0.5523, ry * 0.5523];
  return [['M', cx - rx, cy], ['C', cx - rx, cy - b, cx - a, cy - ry, cx, cy - ry], ['C', cx + a, cy - ry, cx + rx, cy - b, cx + rx, cy], ['C', cx + rx, cy + b, cx + a, cy + ry, cx, cy + ry], ['C', cx - a, cy + ry, cx - rx, cy + b, cx - rx, cy], ['Z']];
};

export const PICTURES: Readonly<Record<string, Picture | undefined>> = {
  bicycle: {
    size: 132,
    h: 0.66,
    thin: true,
    shapes: [
      { d: round(-0.3, -0.2, 0.19), as: 'line' },
      { d: round(0.3, -0.2, 0.19), as: 'line' },
      { d: poly([[-0.3, -0.2], [-0.04, -0.2], [-0.13, -0.5]]), as: 'line' },
      { d: poly([[-0.04, -0.2], [0.18, -0.5], [-0.13, -0.5]], false), as: 'line' },
      { d: poly([[0.3, -0.2], [0.18, -0.5], [0.15, -0.64], [0.26, -0.64]], false), as: 'line' },
      { d: poly([[-0.13, -0.5], [-0.15, -0.57]], false), as: 'line' },
      { d: poly([[-0.23, -0.57], [-0.07, -0.57]], false), as: 'line' },
    ],
  },
  gate: {
    size: 100,
    h: 0.86,
    shapes: [
      { d: rect(-0.4, -0.64, 0.4, -0.57), as: 'body' },
      { d: rect(-0.4, -0.24, 0.4, -0.17), as: 'body' },
      ...[-0.27, -0.09, 0.09, 0.27].map((x) => ({ d: poly([[x - 0.045, -0.72], [x, -0.78], [x + 0.045, -0.72], [x + 0.045, -0.05], [x - 0.045, -0.05]]), as: 'body' as const })),
      { d: rect(-0.5, -0.86, -0.39, 0), as: 'body' },
      { d: rect(0.39, -0.86, 0.5, 0), as: 'body' },
    ],
  },
  cube: { size: 30, h: 0.95, shapes: [{ d: rect(-0.47, -0.94, 0.47, 0), as: 'key' }] },
  bowl: {
    size: 124,
    h: 0.48,
    inside: { rim: -0.48, spread: [['M', -0.42, -0.34], ['L', 0.42, -0.34], ['C', 0.38, -0.12, 0.26, -0.05, 0.15, -0.05], ['L', -0.15, -0.05], ['C', -0.26, -0.05, -0.38, -0.12, -0.42, -0.34], ['Z']] },
    shapes: [{ d: [['M', -0.5, -0.48], ['L', 0.5, -0.48], ['C', 0.48, -0.14, 0.32, 0, 0.17, 0], ['L', -0.17, 0], ['C', -0.32, 0, -0.48, -0.14, -0.5, -0.48], ['Z']], as: 'body' }],
  },
  counter: {
    size: 236,
    h: 0.34,
    top: 0.34,
    shapes: [
      { d: rect(-0.46, -0.3, 0.46, 0), as: 'plane' },
      { d: rect(-0.5, -0.34, 0.5, -0.29), as: 'body' },
      { d: poly([[0, -0.26], [0, -0.03]], false), as: 'ink' },
      { d: poly([[-0.06, -0.2], [-0.06, -0.13]], false), as: 'ink' },
      { d: poly([[0.06, -0.2], [0.06, -0.13]], false), as: 'ink' },
    ],
  },
  window: {
    size: 92,
    h: 1.15,
    raised: 92,
    shapes: [
      { d: rect(-0.5, -1.15, 0.5, 0), as: 'body' },
      ...[[-0.43, -1.08], [0.04, -1.08], [-0.43, -0.53], [0.04, -0.53]].map(([x, y]) => ({ d: rect(x, y, x + 0.39, y + 0.46), as: 'screen' as const })),
    ],
  },
  oven: {
    size: 112,
    h: 1.02,
    shapes: [
      { d: rect(-0.5, -1.02, 0.5, 0), as: 'body' },
      { d: rect(-0.37, -0.62, 0.37, -0.14), as: 'screen' },
      { d: poly([[-0.3, -0.71], [0.3, -0.71]], false), as: 'ink' },
      ...[-0.3, -0.1, 0.1, 0.3].map((x) => ({ d: round(x, -0.88, 0.05), as: 'screen' as const })),
    ],
  },
  room: {
    size: 214,
    h: 0.94,
    room: true,
    shapes: [
      { d: rect(-0.5, -0.94, 0.5, 0), as: 'plane' },
      { d: rect(0.24, -0.46, 0.42, 0), as: 'screen' },
      { d: poly([[-0.5, 0], [0.5, 0]], false), as: 'ink' },
    ],
  },
  wind: {
    size: 170,
    h: 0.62,
    raised: 84,
    shapes: [
      { d: [['M', -0.42, -0.4], ['L', 0.16, -0.4], ['C', 0.38, -0.4, 0.38, -0.64, 0.2, -0.62], ['C', 0.12, -0.61, 0.11, -0.53, 0.16, -0.5]], as: 'line' },
      { d: [['M', -0.5, -0.26], ['L', 0.32, -0.26], ['C', 0.54, -0.26, 0.54, -0.5, 0.38, -0.48]], as: 'line' },
      { d: [['M', -0.36, -0.16], ['L', 0.1, -0.16], ['C', 0.3, -0.16, 0.3, 0.02, 0.14, 0], ['C', 0.07, -0.01, 0.07, -0.07, 0.1, -0.09]], as: 'line' },
    ],
  },
  kickstand: {
    size: 62,
    h: 1,
    shapes: [{ d: poly([[-0.14, -1], [0.14, -1]], false), as: 'line' }, { d: poly([[0, -1], [0, -0.04], [0.2, -0.04]], false), as: 'line' }],
  },
};

/** Pictures from elsewhere, for looks with none here. Only what draws inside `withPictures` has any. */
export type PictureSource = (look: string) => Picture | undefined;
let elsewhere: PictureSource = () => undefined;
export function withPictures<T>(source: PictureSource, draw: () => T): T {
  const was = elsewhere;
  elsewhere = source;
  try {
    return draw();
  } finally {
    elsewhere = was;
  }
}
export const pictureOf = (look: string): Picture | undefined => PICTURES[look] ?? elsewhere(look);

const LINE: StyleRef = { role: 'subject', line: 'strong' };
const STYLES: Record<Ink, StyleRef> = { body: STYLE.surface, key: STYLE.key, plane: STYLE.plane, screen: STYLE.screen, line: LINE, ink: STYLE.fine };

/** A change of a picture's points: how the thing is. */
export type Move = (x: number, y: number) => Point;
const AS_IT_IS: Move = (x, y) => [x, y];

/** How a thing can be, in a word: drawn by moving its picture's points. Any other word is written under it. */
export const MOVES: Readonly<Record<string, ((p: Picture) => Move) | undefined>> = {
  // Bent over from its foot, its top lowest.
  drooped: (p) => {
    const bend = 1.15 / p.h;
    return (x, y) => {
      const a = -y * bend;
      const back = (1 - Math.cos(a)) / bend;
      return [back + x * Math.cos(a), -Math.sin(a) / bend + x * Math.sin(a)];
    };
  },
  lying: (p) => (p.thin ? (x, y) => [x - y * 0.34, y * 0.4] : (x, y) => [-y - p.h / 2, x - 0.5]),
  slipped: (p) => {
    // One picture from elsewhere has no way of its own to slip: it leans.
    if (p.plain) return (x, y) => [x * 0.92 - y * 0.38, y * 0.92 + x * 0.1];
    const [c, s] = [Math.cos(1), Math.sin(1)];
    return (x, y) => [x * c - (y + 1) * s, x * s + (y + 1) * c - 1];
  },
};

const path = (d: readonly Cmd[], x: number, y: number, w: number, move: Move): string =>
  d
    .map(([c, ...v]) => {
      const pts: string[] = [];
      for (let i = 0; i < v.length; i += 2) {
        const [px, py] = move(v[i], v[i + 1]);
        pts.push(`${kit.r2(x + px * w)} ${kit.r2(y + py * w)}`);
      }
      return c + pts.join(' ');
    })
    .join('');

/** The picture, standing at (x, y), `w` wide; all in one style when given one. */
export function drawPicture(p: Picture, id: string, x: number, y: number, w: number, cites: readonly string[], why: string, style?: StyleRef, move: Move = AS_IT_IS): SceneElement[] {
  return p.shapes.map((s, i) => kit.path(`${id}-${i}`, path(s.d, x, y, w, move), style ?? STYLES[s.as], cites, why));
}

/** What has spread inside it, or (with nothing to hold it) flat on the ground. */
export function drawSpread(p: Picture | undefined, id: string, x: number, y: number, w: number, cites: readonly string[], why: string, style: StyleRef = STYLE.key): SceneElement[] {
  return [kit.path(`${id}-spread`, path(p?.inside?.spread ?? round(0, -0.07, 0.5, 0.07), x, y, w, AS_IT_IS), style, cites, why)];
}

/** Warmth rising from (x, y). */
export function drawWarmth(id: string, x: number, y: number, cites: readonly string[], why: string): SceneElement[] {
  return [-24, 0, 24].map((dx, i) => kit.path(`${id}-warmth-${i}`, `M${kit.r2(x + dx)} ${kit.r2(y)}C${kit.r2(x + dx + 13)} ${kit.r2(y - 14)} ${kit.r2(x + dx - 13)} ${kit.r2(y - 28)} ${kit.r2(x + dx)} ${kit.r2(y - 44)}`, { role: 'subject', line: 'strong' }, cites, why));
}
