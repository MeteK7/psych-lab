/**
 * How weight feels (Lab, How heavy is it?). A weight runs from 0 to 1 and is only ever set by the
 * person. Nothing here makes one thing heavier because of another, or because of the order.
 */
export type ThingId = 'phone' | 'kettle' | 'own' | 'letter' | 'shoes';
export const THINGS: readonly ThingId[] = ['kettle', 'phone', 'own', 'letter', 'shoes'];

/** Everything starts the same, so that no thing is heavy because we said so. */
export const START_WEIGHT = 0.3;
/** From here on a thing can't be lifted at all. That is a possible answer too. */
export const TOO_HEAVY = 0.97;
/** How far a thing has to come up to count as picked up. */
export const UP = 150;

export const SHELF = { left: 60, right: 1140, y: 440, floor: 664 };

export interface Thing {
  id: ThingId;
  /** What the person gave it. */
  weight: number;
  x: number;
  /** Where it glides to. */
  toX: number;
  /** Height above the shelf, and how fast it's moving. */
  h: number;
  v: number;
  /** How far the shelf gives way under it. */
  sag: number;
  sagV: number;
  onFloor: boolean;
  /** 0 on the shelf, 1 on the floor, and in between on its way. */
  down: number;
  /** Picked up in this morning. */
  up: boolean;
  /** Once picked up it stays in the air for a moment, then comes down gently. Seconds left, or null. */
  rest: number | null;
}

/** The hand on a thing: how far it pulls upwards from where it took hold. */
export interface Hold { id: ThingId; pull: number }
export type Happening = { what: 'up' | 'landed'; id: ThingId; force: number };

export const thing = (id: ThingId, x: number): Thing => ({ id, weight: START_WEIGHT, x, toX: x, h: 0, v: 0, sag: 0, sagV: 0, onFloor: false, down: 0, up: false, rest: null });

/** Places on the shelf for so many things, from left to right. */
export const places = (n: number): number[] => Array.from({ length: n }, (_, i) => 600 + (i - (n - 1) / 2) * 195);

/** How far you have to pull before a thing comes off the shelf. */
export const needs = (weight: number): number => (weight >= TOO_HEAVY ? Infinity : 340 * Math.max(0, weight) ** 1.4);

/** 0: no pull. 1: just enough to lift it. */
export function strain(weight: number, pull: number): number {
  const need = needs(weight);
  if (pull <= 0) return 0;
  return need === Infinity ? Math.min(0.9, pull / 380) : Math.min(1, pull / Math.max(need, 1));
}

/** Moves everything on by `dt` seconds. `light` lends everything no weight, without forgetting what it was given. */
export function step(things: Thing[], hold: Hold | null, dt: number, light = false): Happening[] {
  const happened: Happening[] = [];
  for (const t of things) {
    const weight = light ? 0 : t.weight;
    const pull = hold?.id === t.id ? hold.pull : 0;
    const need = needs(weight);
    const wasAbove = t.h > 0;
    if (pull > need) {
      // A heavy thing follows late and slowly, however far you pull.
      const target = UP * Math.min(1, (pull - need) / (UP * (1 - weight) + 12));
      const late = 0.03 + 0.9 * weight ** 2;
      t.v = Math.max(-600, Math.min((target - t.h) / late, 1400 * Math.exp(-4.2 * weight)));
    } else if (t.rest !== null && t.h > 0) {
      t.rest -= dt;
      t.v = t.rest > 0 ? 0 : -120;
    } else if (t.h > 0) {
      t.v -= 1800 * (0.35 + weight) * dt;
    } else t.v = 0;
    t.h = Math.min(UP, t.h + t.v * dt);
    let landed = 0;
    if (t.h <= 0) {
      if (wasAbove && t.rest === null && t.v < -40) happened.push({ what: 'landed', id: t.id, force: (landed = weight * Math.min(1, -t.v / 500)) });
      t.h = 0;
      t.v = 0;
      t.rest = null;
    }
    if (pull > 0 && t.h >= UP * 0.94 && !t.up) {
      t.up = true;
      t.rest = 0.9;
      happened.push({ what: 'up', id: t.id, force: weight });
    }
    // The shelf springs: it rises as the pull takes the load, and gives when a thing comes down.
    const load = t.onFloor || t.h > 0 ? 0 : weight * (1 - 0.85 * strain(weight, pull));
    t.sagV += landed * 260 + (240 * (80 * load - t.sag) - 15 * t.sagV) * dt;
    t.sag += t.sagV * dt;
    t.x += (t.toX - t.x) * Math.min(1, dt * 7);
    t.down += (Number(t.onFloor) - t.down) * Math.min(1, dt * 9);
  }
  return happened;
}

export const still = (things: readonly Thing[], light = false): boolean =>
  things.every((t) => t.h === 0 && Math.abs(t.sagV) < 0.5 && Math.abs(t.x - t.toX) < 0.2 && Math.abs(t.down - Number(t.onFloor)) < 0.005 && Math.abs(t.sag - (t.onFloor || light ? 0 : 80 * t.weight)) < 0.3);

const ease = (u: number): number => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

/** How deep the shelf hangs at `x`. */
export function depth(things: readonly { x: number; sag: number }[], x: number): number {
  const all = things.reduce((sum, t) => sum + t.sag / (1 + ((x - t.x) / 80) ** 2), 0);
  return 90 * (1 - Math.exp(-all / 90)) * ease((x - SHELF.left) / 160) * ease((SHELF.right - x) / 160);
}

/** The outline of the shelf, with its top edge at `y`. */
export function shelfPath(things: readonly { x: number; sag: number }[], y = SHELF.y): string {
  const xs = Array.from({ length: 55 }, (_, i) => SHELF.left + i * 20);
  const top = xs.map((x) => `${x} ${(y + depth(things, x)).toFixed(1)}`);
  const under = [...xs].reverse().map((x) => `${x} ${(y + 16 + depth(things, x)).toFixed(1)}`);
  return `M${top.join('L')}L${under.join('L')}Z`;
}
