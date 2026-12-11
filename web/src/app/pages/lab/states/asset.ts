import type { StyleRef } from '../../../shared/visual';
import { STYLE } from '../../../scenes/objects';
import type { Cmd, Picture, PictureSource } from '../../../scenes/pictures';
import { Contour, P, boundsOf, contours, moved, oneSide, outer, piecesOf, roomIn, toPath, turnOf } from './shape';

/**
 * Hybrid assets (2026-12-11, Lab only): a thing describes what it can do (its parts, how each moves, how it
 * shows a value), a situation says how the thing is, and this draws it so. The same few ways of being serve
 * every thing: how full it is, where a part of it is, whether it is whole, how it is turned. Where its body's
 * outline comes from (an icon, a drawing) makes no difference, and nothing here knows what a thing is.
 */

/** How a thing is. Every way but `shows`, and the ones that move a named part, is drawn for any outline. */
export interface How {
  /** Its picture, when how it is has one of its own (an icon of it open). */
  look?: string;
  /** How full: 0 to 1. */
  level?: number;
  /** Not whole: 0 to 1, how far apart. */
  apart?: number;
  /** Turned over, in degrees. */
  turned?: number;
  /** A value it shows, as the asset reads it. */
  shows?: string;
  /** Where it is, or, for a part of something, where the part is. */
  place?: Place;
  /** Not there: only its outline. */
  gone?: boolean;
  /** Nothing is known of how it is: its outline, without its parts. */
  unsure?: boolean;
  /** Its parts, by name. */
  parts?: Readonly<Record<string, Place>>;
}

/** Where along its way something is. */
export interface Place {
  /** 0 to 1 along its way; where it would be, when absent. */
  at?: number;
  /** Where it would be: its outline is drawn there. */
  from?: number;
  /** It can't move on. */
  held?: boolean;
  /** It moves on. */
  going?: boolean;
}

/** A part that moves: turned about a point, or along a line. */
export interface Part {
  d: readonly Cmd[];
  style?: StyleRef;
  /** The point it turns about. */
  at: P;
  /** Its whole way: how far it turns, in radians clockwise, or slides. */
  turn?: number;
  slide?: P;
}

export interface Asset {
  /** Its body: another source's picture, by look, or its own. */
  body: string | Picture;
  /** Only the body's outer edge: what is drawn in it comes from the parts. */
  edge?: boolean;
  parts?: Readonly<Record<string, Part>>;
  /** Parts spoken of together; the last is the one that shows how they move. */
  groups?: Readonly<Record<string, readonly string[]>>;
  /** The part meant when only the thing itself is spoken of. */
  main?: string;
  /** Where its parts are when it shows a value. */
  shows?: (value: string) => Readonly<Record<string, number>> | undefined;
}

type Drawn = Picture['shapes'][number] & { style?: StyleRef };
/** A picture whose shapes may each have their own style (`styledAs` in compose.ts puts it on). */
export interface StatePicture extends Picture {
  shapes: readonly Drawn[];
}

const OPEN: StyleRef = STYLE.open;
const LINES = new Set(['line', 'ink']);

const turnedBy = ([ax, ay]: P, a: number) => ([x, y]: P): P => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [ax + (x - ax) * c - (y - ay) * s, ay + (x - ax) * s + (y - ay) * c];
};
const slidBy = ([dx, dy]: P) => ([x, y]: P): P => [x + dx, y + dy];
/** Something with no way of its own goes to the right. */
const ALONG: P = [0.45, 0];
const wayOf = (part: Pick<Part, 'at' | 'turn' | 'slide'>, p: number) => (part.turn ? turnedBy(part.at, part.turn * p) : slidBy([(part.slide ?? ALONG)[0] * p, (part.slide ?? ALONG)[1] * p]));

const straight = (pts: readonly P[]): Cmd[] => pts.map(([x, y], i): Cmd => [i ? 'L' : 'M', x, y]);

const cross = ([x, y]: P, r: number): Drawn[] => [[-r, -r, r, r], [-r, r, r, -r]].map(([a, b, c, d]) => ({ d: straight([[x + a, y + b], [x + c, y + d]]), as: 'line', style: { role: 'subject', line: 'strong' } }));

/** The way something goes on, from where it is: an arrow; dashed and crossed out, when it can't. */
function goingOn(part: Pick<Part, 'at' | 'turn' | 'slide' | 'd'>, p: number, held: boolean): Drawn[] {
  const b = boundsOf(contours(part.d));
  const style = held ? OPEN : STYLE.fine;
  if (part.turn) {
    // Around the point it turns about, out past the middle of it.
    const tips = contours(part.d).flatMap((c) => c.pts).map((q) => [Math.hypot(q[0] - part.at[0], q[1] - part.at[1]), Math.atan2(q[1] - part.at[1], q[0] - part.at[0])] as const);
    const [far, a0] = tips.reduce((m, q) => (q[0] > m[0] ? q : m));
    const sign = Math.sign(part.turn);
    const start = a0 + part.turn * p;
    const at = (r: number, a: number): P => [part.at[0] + r * Math.cos(start + sign * a), part.at[1] + r * Math.sin(start + sign * a)];
    const r = far * 0.82;
    const [from, to] = [0.22, 1.7];
    const arc = Array.from({ length: 13 }, (_, i) => at(r, from + ((to - from) * i) / 12));
    return [
      { d: straight(arc), as: 'line', style },
      { d: straight([at(r - far * 0.16, to - 0.24), at(r, to), at(r + far * 0.16, to - 0.24)]), as: 'line', style: held ? STYLE.hair : STYLE.fine },
      ...(held ? cross(at(r, (from + to) / 2), far * 0.2) : []),
    ];
  }
  const [vx, vy] = part.slide ?? ALONG;
  const n = Math.hypot(vx, vy) || 1;
  const [ux, uy] = [vx / n, vy / n];
  const [cx, cy] = [(b.x0 + b.x1) / 2 + vx * p, (b.y0 + b.y1) / 2 + vy * p];
  const reach = (Math.abs(ux) * (b.x1 - b.x0) + Math.abs(uy) * (b.y1 - b.y0)) / 2;
  const at = (a: number, side: number): P => [cx + ux * (reach + a) - uy * side, cy + uy * (reach + a) + ux * side];
  return [
    { d: straight([at(0.08, 0), at(0.48, 0)]), as: 'line', style },
    { d: straight([at(0.4, -0.07), at(0.48, 0), at(0.4, 0.07)]), as: 'line', style: held ? STYLE.hair : STYLE.fine },
    ...(held ? cross(at(0.26, 0), 0.1) : []),
  ];
}

/** Standing at (0, 0) and one wide again, after being changed. */
function settled(p: StatePicture): StatePicture {
  const b = boundsOf(p.shapes.flatMap((s) => contours(s.d)));
  const w = b.x1 - b.x0;
  if (!(w > 0)) return p;
  const f = ([x, y]: P): P => [(x - (b.x0 + b.x1) / 2) / w, (y - b.y1) / w];
  return { size: p.size * w, h: (b.y1 - b.y0) / w, ...(p.plain ? { plain: true } : {}), ...(p.raised ? { raised: p.raised } : {}), shapes: p.shapes.map((s) => ({ ...s, d: moved(s.d, f) })) };
}

/** The picture of a thing as it is. `assets` describe things; `from` gives a picture for a look. */
export function pictureAs(look: string, how: How, from: PictureSource, assets: Readonly<Record<string, Asset>>): StatePicture | undefined {
  const asset = how.look ? undefined : assets[look];
  const base = asset && typeof asset.body !== 'string' ? asset.body : from(how.look ?? (asset ? (asset.body as string) : look));
  if (!base) return undefined;
  const body: StatePicture = !asset?.edge ? base : { ...base, shapes: base.shapes.map((s) => ({ ...s, d: toPath(outer(contours(s.d))) })) };
  const parts = asset?.parts ?? {};
  if (how.unsure || how.gone) return { ...body, shapes: [...body.shapes, ...(how.gone ? Object.values(parts).map((x) => ({ d: x.d, as: 'line' as const })) : [])].map((s) => ({ ...s, style: OPEN })) };

  let shapes: Drawn[] = [...body.shapes];
  let same = true;

  if (how.level !== undefined) {
    // The thing it fills: the largest of its shapes that has an inside.
    const full = shapes.map((s, i) => ({ i, room: LINES.has(s.as) ? [] : roomIn(contours(s.d)) })).filter((x) => x.room.length);
    const size = (cs: readonly Contour[]) => {
      const b = boundsOf(cs);
      return (b.x1 - b.x0) * (b.y1 - b.y0);
    };
    const most = full.reduce<(typeof full)[number] | undefined>((a, x) => (!a || size(x.room) > size(a.room) ? x : a), undefined);
    if (most) {
      const b = boundsOf(most.room);
      const top = b.y1 - Math.max(0, Math.min(1, how.level)) * (b.y1 - b.y0);
      const shape = shapes[most.i];
      const fill = how.level > 0 ? oneSide(most.room, { at: [0, top], angle: 0 }, 1) : [];
      shapes.splice(most.i, 1, { ...shape, style: STYLE.screen }, ...(fill.length ? [{ d: toPath(fill), as: 'key' as const, style: STYLE.key }] : []), { d: shape.d, as: 'ink', style: { role: 'subject', line: 'regular' } });
    }
  }

  // Its parts, where they are; how the thing is placed goes to its main part, when it has one.
  const names = (name: string) => asset?.groups?.[name] ?? [name];
  const places: Record<string, Place> = {};
  const shown = (how.shows !== undefined && asset?.shows?.(how.shows)) || {};
  for (const [name, at] of Object.entries(shown)) places[name] = { at };
  for (const [name, place] of [...Object.entries(how.parts ?? {}), ...(how.place && asset?.main ? [[asset.main, how.place] as const] : [])]) {
    const all = names(name);
    all.forEach((n, i) => (places[n] = { ...places[n], ...(i === all.length - 1 ? place : place.at !== undefined ? { at: place.at } : {}) }));
  }
  const spoken = new Set(Object.keys(how.parts ?? {}).flatMap(names));
  for (const [name, part] of Object.entries(parts)) {
    const place = places[name] ?? {};
    const p = place.at ?? 0;
    if (place.from !== undefined) shapes.push({ d: moved(part.d, wayOf(part, place.from)), as: 'line', style: OPEN });
    if (place.held || place.going) shapes.push(...goingOn(part, p, !!place.held));
    shapes.push({ d: moved(part.d, wayOf(part, p)), as: 'key', style: spoken.has(name) ? STYLE.mark : (part.style ?? STYLE.mark) });
    if (p || place.from !== undefined || place.held || place.going) same = false;
  }

  // A thing with no part that moves: all of it moves.
  if (how.place && !asset?.main) {
    const { at = 0, from: would, held, going } = how.place;
    const whole = { at: [0, -base.h / 2] as P, d: shapes.flatMap((s) => [...s.d]) };
    const was = shapes;
    shapes = shapes.map((s) => ({ ...s, d: moved(s.d, (q) => wayOf(whole, at)(turnedBy([0, 0], at * 0.22)(q))) }));
    if (would !== undefined) shapes = [...was.map((s) => ({ ...s, d: moved(s.d, wayOf(whole, would)), style: OPEN })), ...shapes];
    if (held || going) shapes.push(...goingOn(whole, at, !!held));
    same = false;
  }

  if (how.apart) {
    // The largest piece of it, and what is drawn on that, cut across its length in a jagged line; one
    // half drawn away from the other.
    const pieces = shapes.flatMap((s) => piecesOf(contours(s.d)).map((cs) => ({ ...s, cs, b: boundsOf(cs) })));
    const area = ({ b }: { b: ReturnType<typeof boundsOf> }) => (b.x1 - b.x0) * (b.y1 - b.y0);
    const main = pieces.reduce((a, x) => (area(x) > area(a) ? x : a)).b;
    const [w, h] = [main.x1 - main.x0, main.y1 - main.y0];
    const on = (b: typeof main) => b.x0 >= main.x0 - 0.01 && b.x1 <= main.x1 + 0.01 && b.y0 >= main.y0 - 0.01 && b.y1 <= main.y1 + 0.01;
    const size = Math.max(w, h);
    const cut = { at: [(main.x0 + main.x1) / 2, (main.y0 + main.y1) / 2] as P, angle: h > w * 1.1 ? -0.25 : -1.15, wide: size * 0.28, deep: size * 0.05 };
    const gap = size * (0.1 + 0.2 * how.apart);
    const [nx, ny] = [-Math.sin(cut.angle), Math.cos(cut.angle)];
    const half = (side: 1 | -1, x: (typeof pieces)[number]): Drawn | null => {
      const all = oneSide(x.cs, cut, side);
      // No crumbs: only what is large enough to be seen as a piece of it.
      const most = Math.max(...all.map((c) => Math.abs(turnOf(c.pts))), 0);
      const kept = all.filter((c) => !c.closed || Math.abs(turnOf(c.pts)) > most * 0.08);
      return kept.length ? { d: side < 0 ? toPath(kept) : moved(toPath(kept), (q) => slidBy([nx * gap, ny * gap])(turnedBy(cut.at, 0.3 * how.apart!)(q))), as: x.as, style: x.style } : null;
    };
    shapes = pieces.flatMap((x) => (on(x.b) ? [half(-1, x), half(1, x)].filter((y): y is Drawn => !!y) : [{ d: toPath(x.cs), as: x.as, style: x.style }]));
    same = false;
  }
  if (how.turned) {
    shapes = shapes.map((s) => ({ ...s, d: moved(s.d, turnedBy([0, 0], (how.turned! * Math.PI) / 180)) }));
    same = false;
  }
  return same ? { ...body, shapes } : settled({ ...body, shapes });
}
