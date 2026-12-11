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

export const ASSETS: Readonly<Record<string, Asset>> = { clock, kickstand };
