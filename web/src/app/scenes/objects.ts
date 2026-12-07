import { SceneElement, StyleRef, artwork, kit } from '../shared/visual';
import { VectorAsset, anchorAt, boxOf, placeAsset } from './vector-asset';

/**
 * Visual Lab, experimental (2026-11-30): reusable scene objects. Each is a small, recognizable thing
 * (a person in a few poses, a handheld device, a message, a desk, a laptop, a chair, a card, a
 * calendar, a flag, a parcel, a progress bar, a day passing), drawn from the Visual System's
 * styles only (roles and materials, never colours), so it follows the theme, light and dark,
 * and high contrast. Nothing here names a domain: an application's scene places these objects.
 * Not part of the engine's public API until it has shown its use. Moved out of the Visual Lab with the
 * in-place composition (CS3, Phase B, 2026-12-07); the Lab imports it from here.
 */
export type Pt = [number, number];
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Cites = readonly string[];

const { shape, path, r2 } = kit;
const rect = (id: string, x: number, y: number, w: number, h: number, rx: number, style: StyleRef, cites: Cites, why: string): SceneElement =>
  shape(id, { type: 'rect', x: r2(x), y: r2(y), width: r2(w), height: r2(h), rx: r2(rx) }, style, cites, why);
const circle = (id: string, cx: number, cy: number, r: number, style: StyleRef, cites: Cites, why: string): SceneElement =>
  shape(id, { type: 'circle', cx: r2(cx), cy: r2(cy), r: r2(r) }, style, cites, why);
const line = (id: string, a: Pt, b: Pt, style: StyleRef, cites: Cites, why: string): SceneElement =>
  shape(id, { type: 'line', x1: r2(a[0]), y1: r2(a[1]), x2: r2(b[0]), y2: r2(b[1]) }, style, cites, why);
const poly = (pts: readonly Pt[], closed = true) => `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}${closed ? 'Z' : ''}`;

export const STYLE = {
  person: { role: 'context', material: 'tonal' } as StyleRef,
  /** A person: one solid silhouette, so overlapping limbs show no seams. */
  figure: { role: 'context', material: 'solid' } as StyleRef,
  open: { role: 'context', line: 'fine', dash: 'tentative' } as StyleRef,
  surface: { role: 'near', material: 'tonal' } as StyleRef,
  screen: { role: 'ground', material: 'tonal' } as StyleRef,
  plane: { role: 'mid', material: 'tonal' } as StyleRef,
  key: { role: 'subject', material: 'lit' } as StyleRef,
  mark: { role: 'subject', material: 'solid' } as StyleRef,
  ink: { role: 'context', material: 'solid' } as StyleRef,
  hair: { role: 'context', line: 'hair' } as StyleRef,
  fine: { role: 'context', line: 'fine' } as StyleRef,
  intended: { role: 'context', line: 'fine', dash: 'intended' } as StyleRef,
};

export type Pose = 'standing' | 'seated' | 'walking' | 'holding' | 'pointing';
/** Another person in the same pose, told apart by hair and clothing (prepared art only; drawn, they are the same). */
export type Variant = 'b' | 'c';

/** How tall a person stands at scale 1, head to foot. */
export const PERSON_HEIGHT = 170;
/** How tall each pose's prepared figure is at scale 1, top to floor: seated, with its own chair, is lower. */
const POSE_HEIGHT: Record<Pose, number> = { standing: 170, holding: 170, pointing: 170, walking: 168, seated: 142 };

/**
 * Prepared art (vector-asset.ts), by what it shows, used in place of the drawn object when present.
 * Empty by default: the Lab's stage page fills it from the drafts when asked (prepared.ts), and the
 * drawn objects stay the fallback.
 */
export const PREPARED: Partial<Record<PreparedKey, VectorAsset>> = {};
export type PreparedKey = `person-${Pose}` | `person-seated-${Variant}` | 'person-walking-free' | 'laptop' | 'phone' | 'parcel';

/** What a prepared figure in each pose brings besides itself (the engine's ART_BRINGS). */
const BRINGS: Partial<Record<Pose, readonly string[]>> = { seated: artwork.ART_BRINGS['figure-seated'], walking: artwork.ART_BRINGS['figure-walking'], holding: artwork.ART_BRINGS['figure-holding'] };

/**
 * What the meaning being drawn supports, of what prepared figures bring: undefined while a
 * hand-composed scene draws (it says what it means, bag and all), a set while a scene generated from
 * meaning draws. A figure that would bring something unsupported isn't used.
 */
/**
 * Draws with the drawn objects only, whatever prepared art is loaded: an exercise's people carry no
 * clothing, hair, age or gender cues (visual-policy.md §3), and only the Visual Lab ever loads prepared art.
 */
export function drawnOnly<T>(draw: () => T): T {
  const kept = { ...PREPARED };
  for (const key of Object.keys(PREPARED) as PreparedKey[]) delete PREPARED[key];
  try {
    return draw();
  } finally {
    Object.assign(PREPARED, kept);
  }
}

let SUPPORTED: ReadonlySet<string> | undefined;
export function withSupported<T>(extras: ReadonlySet<string> | undefined, draw: () => T): T {
  const was = SUPPORTED;
  SUPPORTED = extras;
  try {
    return draw();
  } finally {
    SUPPORTED = was;
  }
}

/** Prepared figures drawn, with what they bring, since it was last emptied (the fidelity check reads it). */
export const ART_USED: { id: string; pose: Pose; brings: readonly string[] }[] = [];

const allowed = (pose: Pose) => !SUPPORTED || (BRINGS[pose] ?? []).every((x) => SUPPORTED!.has(x));

/** What each prepared figure brings with it (its picture includes it), so a scene doesn't draw it twice. */
const CARRIED: Partial<Record<Pose, 'chair' | 'bag' | 'phone'>> = { seated: 'chair', walking: 'bag', holding: 'phone' };

/** Whether the person drawn in `pose` already brings `thing`: true only with prepared art in place, and allowed. */
export function carries(pose: Pose, thing: 'chair' | 'bag' | 'phone'): boolean {
  return !!PREPARED[`person-${pose}`] && allowed(pose) && CARRIED[pose] === thing;
}

/**
 * A person, feet at (x, y), `s` the scale (1 is about 150 units tall), facing right. Poses:
 * standing, seated (on something at seat height), walking, holding something up in front, and
 * pointing (one arm raised forward, reaching to something). `open` draws only an outline in the
 * tentative dash: someone not yet known. `variant`: another person in the same pose. `own`: the person
 * the exercise is about, told apart by the area colour (visual-policy §3, people in a situation), never
 * by size or detail.
 */
export function person(id: string, x: number, y: number, pose: Pose, s: number, cites: Cites, why: string, open = false, variant?: Variant, own = false): SceneElement[] {
  // Prepared art for this pose, when there is any: placed by its feet, as tall as the drawn figure;
  // open, its silhouette alone.
  // Not when it would bring what the meaning doesn't support: then a variant without it, if there is one.
  const art = allowed(pose) ? preparedPerson(pose, variant) : pose === 'walking' ? PREPARED['person-walking-free'] : undefined;
  if (art && (!open || art.outline)) {
    ART_USED.push({ id, pose, brings: allowed(pose) ? (BRINGS[pose] ?? []) : [] });
    return placeAsset(art, id, [x, y], 'foot', POSE_HEIGHT[pose] * s, own && !open ? 'subject' : 'context', cites, why, false, open);
  }
  // Otherwise one silhouette in one tone, no seams: a head, a rounded body, and limbs as rounded strokes.
  const P = (px: number, py: number): Pt => [x + px * s, y + py * s];
  const parts: string[] = [];
  const limb = (a: Pt, b: Pt, r: number) => parts.push(capsule(P(...a), P(...b), r * s));
  const body = (x0: number, y0: number, x1: number, y1: number) => parts.push(kit.roundedRect(x + x0 * s, y + y0 * s, (x1 - x0) * s, (y1 - y0) * s, 9 * s));
  let head: Pt;
  if (pose === 'seated') {
    head = [4, -124];
    body(-14, -106, 20, -44);
    limb([2, -48], [42, -48], 8);
    limb([42, -48], [44, -5], 7);
    limb([14, -98], [36, -68], 6);
    limb([36, -68], [56, -74], 5);
  } else if (pose === 'walking') {
    head = [6, -154];
    body(-14, -134, 18, -64);
    // Legs apart where they leave the body, and arms that leave it on their outer side only: no thin
    // wedge between two parts, which SVG and canvas would smooth differently.
    limb([10, -70], [28, -5], 7);
    limb([-6, -70], [-22, -7], 7);
    limb([12, -126], [22, -88], 6);
    limb([-8, -126], [-18, -92], 6);
  } else {
    head = [0, -154];
    body(-17, -134, 17, -64);
    // As for walking: the legs a clear gap apart, each arm overlapping the body along its inner side.
    limb([-9, -70], [-10, -5], 7);
    limb([9, -70], [10, -5], 7);
    limb([-20, -126], [-20, -80], 6);
    if (pose === 'holding') {
      limb([17, -126], [40, -102], 6);
      limb([40, -102], [54, -120], 5);
    } else if (pose === 'pointing') limb(DRAWN_REACH_FROM, DRAWN_REACH, 6);
    else limb([20, -126], [20, -80], 6);
  }
  const st = open ? STYLE.open : own ? STYLE.mark : STYLE.figure;
  const [hx, hy] = P(...head);
  const hr = r2(15 * s);
  parts.unshift(`M${r2(hx - hr)} ${r2(hy)}A${hr} ${hr} 0 1 1 ${r2(hx + hr)} ${r2(hy)}A${hr} ${hr} 0 1 1 ${r2(hx - hr)} ${r2(hy)}Z`);
  // One shape: every part turns the same way, so together they fill as one silhouette. A solid one is
  // written twice over: where parts' outlines cross inside it, a renderer's smoothing loses a little
  // coverage (a faint seam, drawn differently by SVG and canvas); filled twice, it sums past full there.
  // An open one is only its outlines, drawn once.
  const d = parts.join('');
  return [path(`${id}-figure`, open ? d : d + d, st, cites, why)];
}

/** The drawn pointing arm: from the shoulder, straight forward. */
const DRAWN_REACH_FROM: Pt = [17, -126];
const DRAWN_REACH: Pt = [62, -124];

/** The prepared art for a person, if any: the variant's own, or else the pose's. */
function preparedPerson(pose: Pose, variant?: Variant): VectorAsset | undefined {
  return (variant && pose === 'seated' ? PREPARED[`person-seated-${variant}`] : undefined) ?? PREPARED[`person-${pose}`];
}

/**
 * How far a person's raised hand reaches, from where they stand (feet at 0, 0), at scale `s`: the
 * prepared art's `reach` anchor, or the drawn arm's end. So a scene can stand them where their
 * hand meets what they reach for.
 */
export function reachOffset(pose: Pose, s: number): Pt {
  const art = preparedPerson(pose);
  const got = art && anchorAt(art, 'reach', [0, 0], 'foot', POSE_HEIGHT[pose] * s);
  return got ?? [DRAWN_REACH[0] * s, DRAWN_REACH[1] * s];
}

/**
 * A rounded stroke from a to b, `r` thick on each side: a limb. Clockwise, as a rounded rect and the
 * head are, so in one path they fill as one; each end turns outwards (a round end, never a bite).
 */
function capsule(a: Pt, b: Pt, r: number): string {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n: Pt = [((b[1] - a[1]) / len) * r, ((a[0] - b[0]) / len) * r];
  const f = (p: Pt) => `${r2(p[0])} ${r2(p[1])}`;
  return `M${f([a[0] + n[0], a[1] + n[1]])}L${f([b[0] + n[0], b[1] + n[1]])}A${r2(r)} ${r2(r)} 0 0 1 ${f([b[0] - n[0], b[1] - n[1]])}L${f([a[0] - n[0], a[1] - n[1]])}A${r2(r)} ${r2(r)} 0 0 1 ${f([a[0] + n[0], a[1] + n[1]])}Z`;
}

/**
 * A handheld device, upright, its screen inset; returns its elements and the screen's box for what it
 * shows. Prepared art, when there is any with a screen, fitted inside the w × h box and centred, its
 * screen (`screen-tl`, `screen-br`) covered in the screen's own tone so what it shows reads the same.
 */
export function device(id: string, x: number, y: number, w: number, h: number, cites: Cites, why: string): { els: SceneElement[]; screen: Box } {
  const art = PREPARED.phone;
  if (art?.anchors['screen-tl'] && art.anchors['screen-br']) {
    const b = boxOf(art);
    const s = Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0));
    const ah = s * (b.y1 - b.y0);
    const at: Pt = [x + w / 2 + (art.anchors['foot'][0] - (b.x0 + b.x1) / 2) * s, y + ah];
    const tl = anchorAt(art, 'screen-tl', at, 'foot', ah)!;
    const br = anchorAt(art, 'screen-br', at, 'foot', ah)!;
    const screen: Box = { x: tl[0], y: tl[1], w: br[0] - tl[0], h: br[1] - tl[1] };
    // Drawn in the people's role (context): the surface role's shaded tones are too close to the
    // possible frame's wash, in dark and in light (measured 1.0–1.9:1); these meet 3:1 (styling.spec).
    return { els: [...placeAsset(art, id, at, 'foot', ah, 'context', cites, why), rect(`${id}-screen`, screen.x, screen.y, screen.w, screen.h, Math.min(screen.w, screen.h) * 0.06, STYLE.screen, cites, why)], screen };
  }
  const screen: Box = { x: x + w * 0.07, y: y + h * 0.09, w: w * 0.86, h: h * 0.82 };
  return {
    els: [
      rect(`${id}-body`, x, y, w, h, w * 0.14, STYLE.surface, cites, why),
      rect(`${id}-screen`, screen.x, screen.y, screen.w, screen.h, w * 0.06, STYLE.screen, cites, why),
      rect(`${id}-speaker`, x + w * 0.4, y + h * 0.035, w * 0.2, h * 0.018, 2, STYLE.ink, cites, why),
    ],
    screen,
  };
}

/** A device lying face down: its back, and one small mark for something waiting on it. */
export function deviceDown(id: string, x: number, y: number, w: number, cites: Cites, why: string, waiting: boolean): SceneElement[] {
  return [rect(`${id}-back`, x, y, w, w * 0.16, w * 0.06, STYLE.surface, cites, why), ...(waiting ? [circle(`${id}-badge`, x + w - 4, y - 3, 5, STYLE.mark, cites, why)] : [])];
}

/**
 * A message bubble with lines of text in it (`lines` long), its tail on `side`. `style`: `key` for a
 * message sent, `open` for one not there, `intended` for one written but not sent.
 */
export function bubble(id: string, x: number, y: number, w: number, lines: number, side: 'left' | 'right', style: StyleRef, cites: Cites, why: string): SceneElement[] {
  const h = 16 + lines * 12;
  const r = 10;
  const tail = side === 'right' ? poly([[x + w - 14, y + h - 2], [x + w + 6, y + h + 8], [x + w - 4, y + h - 10]]) : poly([[x + 14, y + h - 2], [x - 6, y + h + 8], [x + 4, y + h - 10]]);
  const filled = style.material === 'lit' || style.material === 'tonal';
  const out: SceneElement[] = [path(`${id}-shape`, `${kit.roundedRect(x, y, w, h, r)}${tail}`, style, cites, why)];
  if (filled)
    for (let k = 0; k < lines; k++) out.push(rect(`${id}-line-${k}`, x + 10, y + 10 + k * 12, (w - 20) * (k === lines - 1 ? 0.6 : 1), 5, 2.5, STYLE.screen, cites, why));
  else for (let k = 0; k < lines; k++) out.push(line(`${id}-line-${k}`, [x + 10, y + 13 + k * 12], [x + 10 + (w - 20) * (k === lines - 1 ? 0.55 : 1), y + 13 + k * 12], style, cites, why));
  return out;
}

/** A desk seen from the front: its top and two legs, standing on y. */
export function desk(id: string, x: number, y: number, w: number, h: number, cites: Cites, why: string): SceneElement[] {
  return [
    rect(`${id}-top`, x, y - h, w, 10, 3, STYLE.surface, cites, why),
    line(`${id}-leg-left`, [x + 12, y - h + 10], [x + 12, y], STYLE.fine, cites, why),
    line(`${id}-leg-right`, [x + w - 12, y - h + 10], [x + w - 12, y], STYLE.fine, cites, why),
  ];
}

/** An open laptop from the front, its base resting on y. */
export function laptop(id: string, x: number, y: number, w: number, cites: Cites, why: string): SceneElement[] {
  // Prepared art, when there is any: `w` wide, standing on y, in proportion.
  const art = PREPARED.laptop;
  if (art) {
    const b = boxOf(art);
    // In the people's role (context), for contrast on the possible frame (see device()).
    return placeAsset(art, id, [x + w / 2, y], 'foot', (w * (b.y1 - b.y0)) / (b.x1 - b.x0), 'context', cites, why);
  }
  const h = w * 0.62;
  return [
    rect(`${id}-lid`, x + w * 0.06, y - h, w * 0.88, h - 4, 5, STYLE.plane, cites, why),
    rect(`${id}-base`, x, y - 5, w, 5, 2, STYLE.surface, cites, why),
  ];
}

/** A chair, side view, seat at height `seat` above y, its back to the left. */
export function chair(id: string, x: number, y: number, seat: number, cites: Cites, why: string, open = false): SceneElement[] {
  // The prepared seated figure brings its own chair, and its silhouette (open) has one too; without
  // a silhouette, an empty (open) place is still drawn.
  if (carries('seated', 'chair') && (!open || PREPARED['person-seated']?.outline)) return [];
  const st = open ? STYLE.open : STYLE.surface;
  return [
    rect(`${id}-seat`, x - 22, y - seat, 56, 8, 3, st, cites, why),
    rect(`${id}-back`, x - 26, y - seat - 54, 8, 62, 3, st, cites, why),
    line(`${id}-leg-front`, [x + 28, y - seat + 8], [x + 28, y], open ? STYLE.open : STYLE.fine, cites, why),
    line(`${id}-leg-back`, [x - 20, y - seat + 8], [x - 20, y], open ? STYLE.open : STYLE.fine, cites, why),
  ];
}

/** A card (a task, a notice, an entry), with two lines of text on it. */
export function card(id: string, x: number, y: number, w: number, h: number, style: StyleRef, cites: Cites, why: string): SceneElement[] {
  const ink = style.dash ? style : STYLE.screen;
  return [
    rect(`${id}-shape`, x, y, w, h, 6, style, cites, why),
    ...(style.dash
      ? [line(`${id}-line-0`, [x + 10, y + h * 0.4], [x + w - 12, y + h * 0.4], ink, cites, why)]
      : [rect(`${id}-line-0`, x + 10, y + h * 0.3, w - 22, 5, 2.5, ink, cites, why), rect(`${id}-line-1`, x + 10, y + h * 0.3 + 11, (w - 22) * 0.75, 5, 2.5, ink, cites, why)]),
  ];
}

/**
 * A calendar of `weeks` rows of `days` columns; returns its elements and the centre of each day's cell.
 * `edged`: each day outlined in the people's line, on a lighter page with its head in the same tint, so every
 * day, and any line crossing the head, keeps 3:1 (measured);
 * off by default, so scenes that don't ask for it are unchanged.
 */
export function calendar(id: string, x: number, y: number, w: number, h: number, weeks: number, days: number, cites: Cites, why: string, edged = false): { els: SceneElement[]; cell: (week: number, day: number) => Pt } {
  const head = 22;
  const cw = w / days;
  const ch = (h - head) / weeks;
  const els: SceneElement[] = [rect(`${id}-page`, x, y, w, h, 10, edged ? STYLE.plane : STYLE.surface, cites, why), rect(`${id}-head`, x, y, w, head, 10, STYLE.plane, cites, why)];
  for (let wk = 0; wk < weeks; wk++)
    for (let d = 0; d < days; d++) {
      els.push(rect(`${id}-cell-${wk}-${d}`, x + d * cw + 4, y + head + wk * ch + 4, cw - 8, ch - 8, 4, STYLE.screen, cites, why));
      if (edged) els.push(rect(`${id}-cell-${wk}-${d}-edge`, x + d * cw + 4, y + head + wk * ch + 4, cw - 8, ch - 8, 4, STYLE.hair, cites, 'Where one day ends.'));
    }
  return { els, cell: (wk, d) => [x + d * cw + cw / 2, y + head + wk * ch + ch / 2] };
}

/** A flag on a pole whose foot is at (x, y): filled where it stands, an empty outline (`was`) where it stood. */
export function flag(id: string, x: number, y: number, h: number, cites: Cites, why: string, was = false): SceneElement[] {
  return [
    line(`${id}-pole`, [x, y], [x, y - h], was ? STYLE.hair : STYLE.fine, cites, why),
    path(`${id}-cloth`, poly([[x, y - h], [x + h * 0.55, y - h * 0.8], [x, y - h * 0.6]]), was ? STYLE.fine : STYLE.key, cites, why),
  ];
}

/** A parcel, its foot at (x, y), `s` wide, with its tape. `open`: only its outline, dashed: one that isn't there. */
export function parcel(id: string, x: number, y: number, s: number, cites: Cites, why: string, open = false): SceneElement[] {
  // Prepared art, when there is any: `s` wide, standing on y, in proportion.
  const art = PREPARED.parcel;
  if (art && (!open || art.outline)) {
    const b = boxOf(art);
    // In the people's role (context), for contrast on the possible frame (see device()).
    return placeAsset(art, id, [x, y], 'foot', (s * (b.y1 - b.y0)) / (b.x1 - b.x0), 'context', cites, why, false, open);
  }
  if (open) return [rect(`${id}-box`, x - s / 2, y - s, s, s, 4, STYLE.open, cites, why)];
  return [rect(`${id}-box`, x - s / 2, y - s, s, s, 4, STYLE.surface, cites, why), line(`${id}-tape`, [x, y - s], [x, y], STYLE.fine, cites, why)];
}

/** A bar `planned` long in the intended dash, and the part `actual` long drawn solid over it. */
export function progress(id: string, x: number, y: number, planned: number, actual: number, cites: Cites, why: string): SceneElement[] {
  return [
    rect(`${id}-planned`, x, y, planned, 14, 7, STYLE.intended, cites, why),
    rect(`${id}-actual`, x, y + 3, actual, 8, 4, STYLE.mark, cites, why),
  ];
}

/** A day passing over (x0..x1): an arc from a sun to a moon at height y. */
export function dayPassing(id: string, x0: number, x1: number, y: number, cites: Cites, why: string): SceneElement[] {
  const mid = (x0 + x1) / 2;
  const moon = `M${r2(x1 - 2)} ${r2(y - 10)}A11 11 0 1 0 ${r2(x1 + 8)} ${r2(y + 8)}A8 8 0 1 1 ${r2(x1 - 2)} ${r2(y - 10)}Z`;
  return [
    path(`${id}-arc`, `M${r2(x0)} ${r2(y)}Q${r2(mid)} ${r2(y - 46)} ${r2(x1)} ${r2(y)}`, STYLE.hair, cites, why),
    circle(`${id}-sun`, x0, y, 9, STYLE.surface, cites, why),
    path(`${id}-moon`, moon, STYLE.surface, cites, why),
  ];
}

export { circle, line, rect };
