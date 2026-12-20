import type { Cmd, Picture } from '../../../scenes/pictures';
import { PICTURES } from '../../../scenes/pictures';
import type { Asset } from './asset';

/**
 * Things described by hand (2026-12-11, Lab only): what an icon can't say of itself, its parts and how they
 * move. Kept as few as the situations need: everything else is drawn from an icon as it is.
 */
const bar = (x0: number, y0: number, x1: number, y1: number): Cmd[] => [['M', x0, y0], ['L', x1, y0], ['L', x1, y1], ['L', x0, y1], ['Z']];
const ALL_ROUND = Math.PI * 2;

const clock: Asset = {
  body: 'clock',
  edge: true,
  parts: {
    hour: { d: bar(-0.032, -0.75, 0.032, -0.47), at: [0, -0.5], turn: ALL_ROUND },
    minute: { d: bar(-0.022, -0.89, 0.022, -0.46), at: [0, -0.5], turn: ALL_ROUND },
  },
  groups: { hands: ['hour', 'minute'] },
  shows: (value) => {
    const [h, m] = value.split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? { hour: ((h % 12) + m / 60) / 12, minute: m / 60 } : undefined;
  },
};

const stand = PICTURES['kickstand']!;
const kickstand: Asset = {
  body: { ...stand, shapes: stand.shapes.slice(0, 1) } as Picture,
  parts: { leg: { d: stand.shapes[1].d, at: [0, -1], turn: -1.5, style: { role: 'subject', line: 'strong' } } },
  main: 'leg',
};

// Added for the unseen situations (2026-12-11), before any was drawn.
/** A towel has no icon: a cloth hanging from a rail. Nothing moves; it can be full of water, as anything can. */
const towel: Asset = {
  body: { size: 64, h: 1.25, shapes: [{ d: bar(-0.5, -1.25, 0.5, -1.19), as: 'line' }, { d: bar(-0.42, -1.19, 0.42, 0), as: 'body' }] } as Picture,
};

/** An umbrella, open: one side of its canopy, and the rib under it, can drop about its top. */
const TOP = -0.95;
const side = (s: 1 | -1): Cmd[] => [['M', 0, TOP], ['C', 0.28 * s, TOP, 0.48 * s, -0.78, 0.5 * s, -0.55], ['C', (5 / 12) * s, -0.55 - 0.14 / 3, (1 / 3) * s, -0.55 - 0.14 / 3, 0.25 * s, -0.55], ['C', (1 / 6) * s, -0.55 - 0.14 / 3, (1 / 12) * s, -0.55 - 0.14 / 3, 0, -0.55], ['Z']];
const DROP = 0.7;
const umbrella: Asset = {
  body: {
    size: 96,
    h: 1,
    shapes: [{ d: side(-1), as: 'body' }, { d: bar(-0.012, TOP, 0.012, -0.08), as: 'body' }, { d: [['M', 0.012, -0.08], ['C', 0.012, -0.08 / 3, -0.026 / 3, 0, -0.05, 0], ['C', -0.09, 0, -0.11, -0.02, -0.11, -0.06]], as: 'line' }],
  } as Picture,
  parts: {
    canopy: { d: side(1), at: [0, TOP], turn: DROP, style: { role: 'subject', line: 'regular' } },
    rib: { d: [['M', 0, TOP], ['C', 0.28, TOP, 0.48, -0.78, 0.5, -0.55], ['L', 0.48, -0.55], ['C', 0.46, -0.76, 0.27, -0.91, 0, -0.91], ['Z']], at: [0, TOP], turn: DROP },
  },
};

export const ASSETS: Readonly<Record<string, Asset>> = { clock, kickstand, towel, umbrella };
