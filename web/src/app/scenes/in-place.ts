import { Composed, ESTABLISHED, Layer, SceneElement, composeScene, kit } from '../shared/visual';
import type { RepElement, Statement } from '../shared/visual';
import { Box, STYLE, bubble, calendar, card, circle, line, person, rect } from './objects';
import type { Meaning, Reading } from './meaning';
import { drawable } from './meaning';
import { arrange } from './arrange';
import { Told, apartSets, byName, namedIn, ownScene, thing as thingBy } from './own-scene';

/**
 * The in-place composition: CS3 Stage 1a in the Visual Lab (2026-12-03), moved here for CS3 itself
 * (Phase B, 2026-12-07); the Lab imports it from here. What happened stays where it is,
 * in the middle, unchanged in every state. Around it is a quiet region for what isn't known. A
 * possible explanation is drawn *around* the event, at the elements it is about: in the region, on
 * the side of the one it concerns, or in a place the event itself leaves empty (dashed there, so it
 * never reads as part of what happened). Moving to another explanation empties the region and fills
 * it again; the event never moves.
 *
 * Driven by meaning only (the S12 representation and each reading's possible statements): the event
 * from its reported and implied statements, each reading from its own possible statements, each
 * drawn by a rule for its predicate, at the anchors the event's elements left. Nothing here names a
 * domain or a scenario (the domain-word audit runs on this file).
 *
 * An explanation that says nothing about anything in the event has nothing to be drawn around: it is
 * drawn as a small scene of its own, beside the event (own-scene.ts). An event of things alone takes less
 * room, so there is more around it (engine Stage 2, 2026-12-10).
 *
 * Phases, for an exercise's steps:
 * - `event`: what happened, and the region closed. Nothing about any explanation.
 * - `explore`: one equal mark for each explanation in view, and the one being looked at drawn.
 * - `step`: the viewer's own next step drawn at their side (never an outcome); every explanation
 *   still in view, equal, none shown.
 * - `close`: what happened, the region closed, the marks still equal. Nothing else.
 */

export const IN_PLACE_FRAME = { width: 960, height: 560 } as const;

/** The region of what isn't known, around everything. */
const AROUND: Box = { x: 24, y: 44, w: 912, h: 432 };
/** What happened, in the middle. */
const EVENT: Box = { x: 224, y: 160, w: 512, h: 288 };
const FLOOR = EVENT.y + EVENT.h - 14;
/** What happened, when no one is in it and nothing is said or placed there: smaller, with more room around it. */
const THINGS_ALONE: Box = { ...EVENT, x: 330, w: 300 };
/** The region's free parts: beside the event on each side, and above it. */
const sidesOf = (event: Box) => ({ left: { x0: AROUND.x + 14, x1: event.x - 14 }, right: { x0: event.x + event.w + 14, x1: AROUND.x + AROUND.w - 14 } });
const TOP: Box = { x: EVENT.x, y: AROUND.y + 50, w: EVENT.w, h: EVENT.y - AROUND.y - 58 };

type Side = 'left' | 'right';
interface Anchor extends Box {
  side?: Side;
}

/** What the event drew, and where: each element's box, the side it stands on, and the places it left empty. */
export interface Placed {
  els: SceneElement[];
  /** The room what happened takes. */
  event: Box;
  at: ReadonlyMap<string, Anchor>;
  /** Places the event leaves empty (where something was): an explanation may fill them, dashed. */
  vacated: ReadonlySet<string>;
  /** The figures of a group, one box each (a reading may single some out). */
  members: ReadonlyMap<string, readonly Box[]>;
  /** A surface where things are said (look `thread`): its box, and the free room left in it below what is there. */
  surface?: { id: string; box: Box; free: Box; page?: boolean; lines?: readonly Box[] };
}

const mentions = (s: Statement, id: string) => Object.entries(s.say).some(([k, v]) => k !== 'p' && (v === id || (Array.isArray(v) && v.includes(id))));
const lookOf = (looks: Readonly<Record<string, string>>, e: RepElement | undefined) => (e ? (looks[e.id] ?? (e.kind === 'presence' ? 'figure' : 'thing')) : 'thing');
const countOf = (e: RepElement | undefined) => (typeof e?.count === 'number' ? Math.min(e.count, 4) : e?.count === 'many' ? 4 : e?.count === 'several' ? 3 : 1);
const nameKey = (id: string) => `el.${id}`;

/** What happened, drawn from the reported and implied statements alone, and where each element went. */
export function depictEvent(m: Meaning): Placed {
  const ss = m.rep.statements.filter((s) => ESTABLISHED.includes(s.commitment) && drawable(s));
  const els: SceneElement[] = [];
  const at = new Map<string, Anchor>();
  const vacated = new Set<string>();
  const elements = new Map(m.rep.elements.map((e) => [e.id, e]));
  const look = (id: string) => lookOf(m.looks, elements.get(id));
  const about = (id: string) => ss.filter((s) => mentions(s, id)).map((s) => s.id);

  // The people: the viewer on the left, the others on the right; each named above.
  const people = m.rep.elements.filter((e) => e.kind === 'presence' && look(e.id) === 'figure' && about(e.id).length);
  const event = people.length || m.rep.elements.some((e) => ['thread', 'page', 'sequence'].includes(look(e.id))) ? EVENT : THINGS_ALONE;
  const viewer = people.find((e) => e.own);
  const rest = people.filter((e) => !e.own).slice(0, 2);
  const members = new Map<string, Box[]>();
  // Someone who passes by (`passes`, reported, with them as the one moving): drawn walking on, past the viewer.
  const passing = ss.filter((s) => s.say.p === 'passes' && (s.say as { mover?: string }).mover);
  const moverOf = (id: string) => passing.find((s) => (s.say as { mover?: string }).mover === id);
  const stand = (e: RepElement, x: number, side: Side) => {
    const cites = about(e.id);
    const fig = person(e.id, x, FLOOR, moverOf(e.id) ? 'walking' : 'standing', 0.95, cites, e.own ? 'The one it happened to: in the area colour, told apart by colour and name, never by size or detail.' : 'The other one in what happened.', false, undefined, !!e.own);
    els.push(...fig, kit.label(`${e.id}-who`, nameKey(e.id), [x, FLOOR - 172], 'middle', cites, 'Says who this is.', { width: 80, tone: 'label-soft', names: fig.map((f) => f.id) }));
    at.set(e.id, { x: x - 26, y: FLOOR - 162, w: 52, h: 162, side });
  };
  // Several people as one: a small group, side by side, named once; as many as the count says, at most four.
  const standTogether = (e: RepElement) => {
    const cites = about(e.id);
    const n = countOf(e);
    const scale = 0.72;
    const boxes: Box[] = [];
    for (let k = 0; k < n; k++) {
      // Apart enough that each reads as one person (their shoulders don't touch).
      const x = EVENT.x + EVENT.w - 40 - k * 50;
      // The same figure each time: people in a situation carry no clothing, hair, age or gender cues (visual-policy §3).
      els.push(...person(`${e.id}-${k}`, x, FLOOR, 'standing', scale, cites, 'One of them.'));
      boxes.push({ x: x - 20, y: FLOOR - 162 * scale, w: 40, h: 162 * scale });
    }
    const x0 = Math.min(...boxes.map((b) => b.x));
    const x1 = Math.max(...boxes.map((b) => b.x + b.w));
    const names = els.filter((x) => boxes.some((_, k) => x.id.startsWith(`${e.id}-${k}-`) || x.id === `${e.id}-${k}`)).map((x) => x.id);
    els.push(kit.label(`${e.id}-who`, nameKey(e.id), [(x0 + x1) / 2, FLOOR - 162 * scale - 24], 'middle', cites, 'Says who they are.', { width: 110, tone: 'label-soft', names }));
    members.set(e.id, boxes);
    at.set(e.id, { x: x0, y: FLOOR - 162 * scale, w: x1 - x0, h: 162 * scale, side: 'right' });
  };
  if (viewer) stand(viewer, EVENT.x + 58, 'left');
  rest.forEach((e, k) => (countOf(e) > 1 ? standTogether(e) : stand(e, EVENT.x + EVENT.w - 58 - k * 70, 'right')));
  // The way they came, past the viewer: a track on the ground behind them, from beside the viewer.
  for (const s of passing) {
    const who = at.get((s.say as { mover: string }).mover);
    const by = viewer && at.get(viewer.id);
    if (!who || !by || who === by) continue;
    const [x0, x1] = by.x < who.x ? [by.x + by.w + 18, who.x - 14] : [who.x + who.w + 14, by.x - 18];
    if (x1 - x0 > 20) els.push(line(`${(s.say as { mover: string }).mover}-track`, [x0, FLOOR + 6], [x1, FLOOR + 6], STYLE.hair, [s.id], 'The way they came: past the viewer, walking on.'));
  }

  // A surface between the viewer and the others: where things are said (look `thread`), or a page of
  // written work (look `page`). What is put on it, on the side of the one who put it there, from the top down.
  let surface: Placed['surface'];
  const surfaceEl = m.rep.elements.find((e) => e.kind === 'place' && (look(e.id) === 'thread' || look(e.id) === 'page') && about(e.id).length);
  const surfaceId = surfaceEl?.id;
  if (surfaceId) {
    const page = look(surfaceId) === 'page';
    const top = EVENT.y + (page ? 42 : 36);
    const box: Box = { x: EVENT.x + 120, y: top, w: EVENT.w - 120 - 168, h: FLOOR - 6 - top };
    els.push(rect(surfaceId, box.x, box.y, box.w, box.h, page ? 4 : 12, page ? STYLE.screen : STYLE.plane, about(surfaceId), page ? 'The work: a page of its own.' : 'Where it was said: a surface of its own, set apart from the ground.'));
    // Its edge in the people's line, so the surface keeps 3:1 against the ground (its own edge tone doesn't).
    els.push(rect(`${surfaceId}-edge`, box.x, box.y, box.w, box.h, 12, STYLE.fine, about(surfaceId), 'Where it ends.'));
    let y = box.y + 16;
    for (const s of ss.filter((x) => x.say.p === 'sends')) {
      const say = s.say as { from: string; item: string; to: string };
      const inside = ss.find((x) => x.say.p === 'located-in' && (x.say as { what: string }).what === say.item && (x.say as { place: string }).place === surfaceId);
      if (!inside) continue;
      const side = at.get(say.from)?.side ?? 'left';
      const w = Math.min(page ? 120 : 160, box.w - 40);
      const bx = side === 'left' ? box.x + 14 : box.x + box.w - 14 - w;
      // On a page, what was written on it: a note, on the writer's side; in a conversation, a message.
      els.push(...(page ? card(say.item, bx, y, w, 40, STYLE.key, [s.id, inside.id], 'What was written on it, by them.') : bubble(say.item, bx, y, w, 2, side, STYLE.key, [s.id, inside.id], 'What was said, by them, here.')));
      at.set(say.item, { x: bx, y, w, h: 40, side });
      y += 40 + 14;
      // Answered with nothing: where the answers would be, empty.
      for (const r of ss.filter((x) => x.say.p === 'reacts' && (x.say as { to: string }).to === s.id && (x.say as { kind: string }).kind === 'none')) {
        els.push(rect(`${say.item}-none`, bx + (side === 'left' ? 30 : w - 30 - 64), y - 2, 64, 18, 9, STYLE.open, [r.id], 'Where answers to it would be: none.'));
        y += 18 + 10;
      }
    }
    // A page's own writing below: its lines, which a reading may single one out of.
    const lines: Box[] = [];
    if (page)
      for (let ly = Math.max(y + 10, box.y + 70), k = 0; ly < box.y + box.h - 16; ly += 24, k++) {
        const lw = (box.w - 32) * (k % 3 === 2 ? 0.6 : 1);
        els.push(line(`${surfaceId}-text-${k}`, [box.x + 16, ly], [box.x + 16 + lw, ly], STYLE.hair, about(surfaceId), 'The work itself: its writing.'));
        lines.push({ x: box.x + 16, y: ly, w: lw, h: 0 });
      }
    surface = { id: surfaceId, box, free: { x: box.x + 14, y: y + 6, w: box.w - 28, h: box.y + box.h - 10 - (y + 6) }, page, lines };
    at.set(surfaceId, box);
  }

  // A sequence of places (look `sequence`) and the places that are part of it (look `cell`): a row of cells, in order.
  const parts = ss.filter((s) => s.say.p === 'part-of' && look((s.say as { whole: string }).whole) === 'sequence');
  const whole = (parts[0]?.say as { whole: string } | undefined)?.whole;
  const row: Box = { x: EVENT.x + 124, y: FLOOR - 150, w: EVENT.w - 248, h: 92 };
  const cellAt = new Map<string, Box>();
  if (whole) {
    const cal = calendar(whole, row.x, row.y, row.w, row.h, 1, 5, parts.map((s) => s.id), 'A run of places, in order.', true);
    // Its edge in the people's line, so the run keeps 3:1 against the ground (its own edge tone doesn't).
    els.push(...cal.els, rect(`${whole}-edge`, row.x, row.y, row.w, row.h, 10, STYLE.fine, parts.map((s) => s.id), 'Where the run ends.'));
    at.set(whole, row);
    // Its parts, from the middle outwards; where in the run they are isn't said, so the first is put in the middle.
    const order = [2, 1, 3, 0, 4];
    parts.forEach((s, k) => {
      const [cx, cy] = cal.cell(0, order[k % 5]);
      // Inside the cell, on the ground, so a line drawn in it keeps its contrast (not on the run's tint).
      const box = { x: cx - 18, y: cy - 22, w: 36, h: 44 };
      cellAt.set((s.say as { part: string }).part, box);
      at.set((s.say as { part: string }).part, box);
    });
  }

  // A thing in one place in an earlier phase and another in a later one: where it was, left empty; and the thing now.
  const phases = m.rep.time.phases;
  const placings = ss.filter((s) => s.say.p === 'located-in' && s.phases?.length);
  for (const id of new Set(placings.map((s) => (s.say as { what: string }).what))) {
    const mine = placings.filter((s) => (s.say as { what: string }).what === id).sort((a, b) => phases.indexOf(a.phases![0]) - phases.indexOf(b.phases![0]));
    if (mine.length < 2) continue;
    const [was, now] = [mine[0], mine[mine.length - 1]];
    const from = (was.say as { place: string }).place;
    const to = (now.say as { place: string }).place;
    const fromBox = cellAt.get(from);
    if (!fromBox) continue;
    // Empty: an outline with nothing in it, so anything later drawn in it shows as an addition.
    els.push(rect(`${from}-left`, fromBox.x, fromBox.y, fromBox.w, fromBox.h, 6, STYLE.open, [was.id], 'Where it was: empty now.'));
    vacated.add(from);
    // Where it is now: in its place when that place is drawn; otherwise lifted out of the run's order,
    // so no position says earlier or later.
    const toBox = cellAt.get(to);
    const box = toBox ?? { x: fromBox.x - 10, y: row.y - 92, w: fromBox.w + 20, h: 46 };
    els.push(...card(id, box.x, box.y, box.w, box.h, STYLE.key, [now.id], toBox ? 'Where it is now.' : 'Where it is now isn’t said: lifted out of the order, not put earlier or later.'));
    if (!toBox) els.push(line(`${id}-lifted`, [box.x + box.w / 2, fromBox.y - 4], [box.x + box.w / 2, box.y + box.h + 4], STYLE.hair, [was.id, now.id], 'It came out of where it was.'));
    at.set(id, box);
    at.set(to, box);
  }

  // A thing moved along in time: the way it goes, where it was (its outline, empty) and where it is now.
  // How far isn't drawn to any scale: the way has no days on it.
  for (const s of ss.filter((x) => x.say.p === 'shifts')) {
    const { what, later } = s.say as { what: string; later: boolean };
    if (at.has(what) || vacated.size) continue;
    const [x0, x1] = [event.x + 26, event.x + event.w - 26];
    const foot = FLOOR - 36;
    const w = 72;
    const [first, second] = [x0 + 28, x1 - 92];
    const [was, now] = later ? [first, second] : [second, first];
    const top = foot - w * 1.6;
    const r = { look, words: m.words };
    els.push(
      line(`${what}-way`, [x0, foot], [x1, foot], STYLE.fine, [s.id], 'The way time goes: to the right.'),
      line(`${what}-way-head-1`, [x1 - 9, foot - 7], [x1, foot], STYLE.fine, [s.id], 'The way time goes: to the right.'),
      line(`${what}-way-head-2`, [x1 - 9, foot + 7], [x1, foot], STYLE.fine, [s.id], 'The way time goes: to the right.'),
      ...thingBy({ ...r, style: STYLE.open }, what, was, foot, w, [s.id], 'Where it was: only its outline.').map((e) => ({ ...e, id: `${e.id}-was`, ...(e.kind === 'label' ? { names: (e.names ?? []).map((n) => `${n}-was`) } : {}) }) as SceneElement),
      kit.path(`${what}-moved`, `M${was} ${top - 10}Q${(was + now) / 2} ${top - 62} ${now - (later ? 4 : -4)} ${top - 12}`, STYLE.hair, [s.id], later ? 'It moved along: later than it was.' : 'It moved back: earlier than it was.'),
      line(`${what}-moved-head-1`, [now - (later ? 15 : -15), top - 14], [now - (later ? 4 : -4), top - 12], STYLE.hair, [s.id], 'To here.'),
      line(`${what}-moved-head-2`, [now - (later ? 7 : -7), top - 23], [now - (later ? 4 : -4), top - 12], STYLE.hair, [s.id], 'To here.'),
      ...thingBy({ ...r, style: STYLE.key }, what, now, foot, w, [s.id], 'Where it is now.'),
    );
    at.set(what, { x: now - 6, y: top, w: w + 6, h: foot - top });
  }

  // Nothing above draws any of it: things alone, arranged by what is said of them; and failing that, what it
  // names, by name alone, and nothing claimed of it.
  if (!els.length && ss.length) {
    const told: Told = { ss, elements, look, count: (id) => countOf(elements.get(id)), words: m.words, id: 'base:observed' };
    const about = m.rep.statements.flatMap((s) => (s.say.p === 'question' ? [s.say.about] : []));
    const asked = ss.find((s) => about.includes(s.id));
    const focus = asked && namedIn(asked, elements)[0];
    const things = arrange({ ...told, phases, focus }, { x: event.x + 14, y: event.y + 40, w: event.w - 28, h: FLOOR - event.y - 40 });
    els.push(...(things.els.length ? things.els : byName(told, { ...event, y: event.y + 30, h: event.h - 30 })));
    things.at.forEach((box, id) => at.set(id, box));
    if (!things.els.length) for (const e of els) if (e.kind === 'shape' && e.geometry.type === 'rect') at.set(e.id, { x: e.geometry.x, y: e.geometry.y, w: e.geometry.width, h: e.geometry.height });
  }

  // Something not given by one to another: where it would be, left empty, beside the one who didn't give it.
  for (const s of ss.filter((x) => x.say.p === 'exchange-absent')) {
    const say = s.say as { from: string; to: string };
    const a = at.get(say.from);
    if (!a) continue;
    const w = 86;
    const x = a.side === 'right' ? a.x - w - 26 : a.x + a.w + 26;
    els.push(...bubble(`${say.from}-unsaid`, x, a.y - 30, w, 2, a.side === 'right' ? 'right' : 'left', STYLE.open, [s.id], 'What wasn’t said: its place, empty.').filter((e) => e.id.endsWith('-shape')));
  }
  return { els, event, at, vacated, members, surface };
}

/** A small clock, for a later time. */
function clock(id: string, cx: number, cy: number, style: typeof STYLE.fine, cites: readonly string[], why: string): SceneElement[] {
  return [circle(id, cx, cy, 15, style, cites, why), line(`${id}-hand-1`, [cx, cy], [cx, cy - 9], style, cites, why), line(`${id}-hand-2`, [cx, cy], [cx + 7, cy + 3], style, cites, why)];
}

/**
 * One reading (or the viewer's own step), drawn around the event: each of its statements by its
 * predicate's rule, at the anchors of the elements it names. `step`: drawn as intended (a step not yet
 * taken), not as a possibility.
 */
export function depictAround(m: Meaning, r: Reading, placed: Placed, step = false): SceneElement[] {
  const ss = r.statements.filter(drawable);
  const elements = new Map([...m.rep.elements, ...r.elements].map((e) => [e.id, e]));
  const looks = { ...m.looks, ...(r.looks ?? {}) };
  const look = (id: string) => lookOf(looks, elements.get(id));
  const at = (id: string) => placed.at.get(id);
  const thing = step ? STYLE.intended : STYLE.open;
  const out: SceneElement[] = [];
  // How far down each side is already used, so things on one side stack, never overlap.
  const used: Record<Side, number> = { left: placed.event.y + 40, right: placed.event.y + 40 };
  const SIDE = sidesOf(placed.event);
  // The sides something is drawn at, so a scene of its own takes a free one.
  const taken = new Set<Side>();
  const sideOf = (a: Anchor | undefined): Side => a?.side ?? 'right';
  const stack = (side: Side, h: number) => {
    taken.add(side);
    const y = used[side];
    used[side] += h + 12;
    return { x: (SIDE[side].x0 + SIDE[side].x1) / 2, y };
  };
  const entries = (id: string, side: Side, cites: readonly string[], why: string) => {
    const n = countOf(elements.get(id));
    const { x, y } = stack(side, n * 34 + 4);
    for (let k = 0; k < n; k++) out.push(...card(n > 1 ? `${id}-${k}` : id, x - 42, y + k * 34, 84, 28, thing, cites, why));
  };
  // Room left on the surface where things are said, taken from the top down.
  // A page is written on, not talked in: nothing said goes on it.
  let free = placed.surface && !placed.surface.page ? placed.surface.free : undefined;
  const said = (id: string, side: Side, cites: readonly string[], why: string, w = 140): boolean => {
    if (!free || free.h < 44) return false;
    const x = side === 'left' ? free.x : free.x + free.w - w;
    out.push(...bubble(id, x, free.y, w, 1, side, thing, cites, why).filter((e) => e.id.endsWith('-shape')));
    free = { ...free, y: free.y + 42, h: free.h - 42 };
    return true;
  };
  const drawNew = (id: string, side: Side, cites: readonly string[], why: string) => {
    const l = look(id);
    if (l === 'bubble' && said(id, side, cites, why)) return;
    if (l === 'clock') {
      const { x, y } = stack(side, 34);
      out.push(...clock(id, x, y + 17, thing, cites, why));
    } else if (l === 'figure') {
      taken.add(side);
      out.push(...person(id, (SIDE[side].x0 + SIDE[side].x1) / 2, FLOOR, 'standing', 0.8, cites, why, true));
    } else entries(id, side, cites, why);
  };

  for (const s of ss) {
    const say = s.say as unknown as Record<string, string>;
    switch (s.say.p) {
      // Something in a place the event left empty: there, dashed.
      case 'located-in': {
        const p = at(say['place']);
        // Inset in the empty outline, with something written on it: an addition, never the outline itself.
        if (p && placed.vacated.has(say['place']) && !at(say['what'])) out.push(...card(say['what'], p.x + 6, p.y + 8, p.w - 12, p.h - 16, thing, [s.id], 'In the place it left: possibly.'));
        break;
      }
      // Waiting: whichever of the two isn't in the event, beside the one who is.
      case 'waiting': {
        const [here, other] = at(say['for']) ? [say['for'], say['what']] : [say['what'], say['for']];
        if (at(here) && !at(other)) {
          const side = sideOf(at(here));
          const top = used[side];
          drawNew(other, side, [s.id], step ? 'What they would wait for.' : 'Something waiting for them, not known.');
          // A dotted lead from it to the edge of what happened, on their side: it is theirs, and still outside what is known.
          const y = top + 14;
          const [x0, x1] = side === 'left' ? [(SIDE.left.x0 + SIDE.left.x1) / 2 + 42, placed.event.x] : [placed.event.x + placed.event.w, (SIDE.right.x0 + SIDE.right.x1) / 2 - 42];
          if (look(other) !== 'figure' && look(other) !== 'clock' && !(look(other) === 'bubble' && placed.surface)) out.push(line(`${other}-toward`, [x0 + 4, y], [x1 - 4, y], thing, [s.id], 'Toward them, from outside what is known.'));
        }
        break;
      }
      // More of something where it is now than where it was: more room drawn around it.
      case 'exceeds': {
        const a = at(say['a']);
        if (a) out.push(rect(`${say['a']}-more`, a.x - 22, a.y - 14, a.w + 44, a.h + 28, 12, thing, [s.id], 'More room around it than where it was.'));
        break;
      }
      // Someone sends things to another: from beyond them, on their side; raised when above them.
      case 'sends': {
        const from = at(say['from']);
        const to = at(say['to']);
        if (from && to && free && said(say['item'], sideOf(from), [s.id], step ? 'What they would say there: not yet said.' : 'Something said there: possibly.')) {
          // Where things are said: there, on the sender's side, below what is already there.
        } else if (from && to) {
          // Between two in the event: a message on its way, from the first.
          const w = 104;
          const x = from.side === 'right' ? from.x - w - 10 : from.x + from.w + 10;
          const why = step ? 'What they would send: not yet sent.' : 'Something sent: possibly.';
          const page = placed.surface?.box;
          if (page && x < page.x + page.w && x + w > page.x && from.y - 40 < page.y + page.h && from.y > page.y) {
            // Something is between them where it would go: beside the sender instead, outside, pointing in.
            const side = sideOf(from);
            const p = stack(side, 44);
            out.push(...bubble(say['item'], p.x - w / 2, p.y, w, 2, side === 'left' ? 'right' : 'left', thing, [s.id], why));
          } else out.push(...bubble(say['item'], x, from.y - 40, w, 2, from.side === 'right' ? 'right' : 'left', thing, [s.id], why));
        } else if (from && !to) {
          // To others who aren't in what happened: a few of them, open, beyond the sender, each with what was sent.
          const side = sideOf(from);
          taken.add(side);
          const n = countOf(elements.get(say['to']));
          const cx = (SIDE[side].x0 + SIDE[side].x1) / 2;
          for (let k = 0; k < n; k++) {
            const x = cx + (k - (n - 1) / 2) * 44;
            out.push(...person(n > 1 ? `${say['to']}-${k}` : say['to'], x, FLOOR, 'standing', 0.5, [s.id], 'More people it went to as well: possible, so open.', true));
            out.push(...card(n > 1 ? `${say['item']}-${k}` : say['item'], x - 16, FLOOR - 128, 32, 22, thing, [s.id], 'The same, to each of them.'));
          }
        } else if (to && !from) {
          const side = sideOf(to);
          taken.add(side);
          const raised = ss.some((x) => x.say.p === 'above' && (x.say as { a: string }).a === say['from']);
          const above = ss.find((x) => x.say.p === 'above' && (x.say as { a: string }).a === say['from']);
          const cx = (SIDE[side].x0 + SIDE[side].x1) / 2 + (side === 'right' ? 18 : -18);
          const floor = raised ? FLOOR - 136 : FLOOR;
          if (raised) out.push(rect(`${say['from']}-ledge`, cx - 46, floor, 92, 6, 3, thing, [above!.id], 'Higher up than them.'));
          out.push(...person(say['from'], cx, floor, 'standing', 0.62, [s.id, ...(above ? [above.id] : [])], 'A person sending things their way: possible, so open, never drawn like the people who are there.', true));
          const n = countOf(elements.get(say['item']));
          const towards = side === 'right' ? -1 : 1;
          for (let k = 0; k < n; k++) out.push(...card(n > 1 ? `${say['item']}-${k}` : say['item'], cx + towards * (30 + k * 16) - 22, floor + 20 + k * 30, 44, 24, thing, [s.id], 'What they send, coming down to them.'));
        }
        break;
      }
      // One thing before another that is in the event: a row of them first, then a line down to it.
      case 'precedes': {
        const b = at(say['b']);
        if (!b || at(say['a'])) break;
        const n = countOf(elements.get(say['a']));
        const w = 64;
        const x1 = b.x + b.w / 2 - 20;
        for (let k = 0; k < n; k++) out.push(...card(n > 1 ? `${say['a']}-${k}` : say['a'], x1 - (n - k) * (w + 10), TOP.y + 4, w, 30, thing, [s.id], 'Other things, first.'));
        out.push(line(`${say['a']}-then`, [x1 - 6, TOP.y + 19], [b.x + b.w / 2, b.y - 6], STYLE.fine, [s.id], 'Then this.'));
        break;
      }
      // Something held at hand: small, beside them.
      case 'holds': {
        const who = at(say['who']);
        if (who && !at(say['what'])) {
          const x = who.side === 'right' ? who.x - 24 : who.x + who.w + 4;
          out.push(rect(say['what'], x, who.y + 70, 20, 34, 4, thing, [s.id], step ? 'Something to check with, in hand.' : 'Something in hand.'));
        }
        break;
      }
      // Something pushed along by things after it: those things, below it, filling the room it had.
      case 'displaced': {
        const what = at(say['what']);
        if (!what || at(say['by'])) break;
        const n = countOf(elements.get(say['by']));
        for (let k = 0; k < n && free && free.h >= 36; k++) {
          out.push(...card(n > 1 ? `${say['by']}-${k}` : say['by'], free.x, free.y, free.w, 28, thing, [s.id], 'Things after it, pushing it up and out of view.'));
          free = { ...free, y: free.y + 36, h: free.h - 36 };
        }
        break;
      }
      // Something not said by one to another, in a reading: its place, empty, outside, on the side of the one who holds it back.
      case 'exchange-absent': {
        const a = at(say['from']);
        if (!a) break;
        const side = sideOf(a);
        const { x, y } = stack(side, 44);
        out.push(...bubble(`${say['from']}-held`, x - 56, y, 112, 2, side === 'right' ? 'left' : 'right', thing, [s.id], 'Something not said to them: held back, its place empty.').filter((e) => e.id.endsWith('-shape')));
        break;
      }
      // A feature of something in the event: an open ring around it, with the content's own mark for the feature (`mark.<feature>`), if it has one.
      case 'form': {
        const a = at(say['what']);
        const key = `mark.${say['feature']}`;
        if (!a) break;
        // The whole of it ringed (it is about the thing itself, not about anyone), and the mark beside the
        // ring, away from the side it stands on, large enough to be seen at a glance.
        const pad = 4;
        const r = 16;
        const away = sideOf(a) === 'right' ? -1 : 1;
        const edge = away > 0 ? a.x + a.w + pad : a.x - pad;
        const [cx, cy] = [edge + away * (8 + r), a.y + a.h / 2 - 2];
        out.push(rect(`${say['what']}-feature-ring`, a.x - pad, a.y - pad, a.w + 2 * pad, a.h + 2 * pad, 14, thing, [s.id], 'Something about how it is, all of it: possibly.'));
        // The content's own mark for the feature, when it has one; without one, the ring alone.
        if (!m.words[key]) break;
        out.push(circle(`${say['what']}-feature`, cx, cy, r, thing, [s.id], 'Something about how it is: possibly.'));
        out.push(kit.label(`${say['what']}-feature-mark`, key, [cx, cy + 6], 'middle', [s.id], 'Which feature, in the content’s own mark.', { tone: 'label', names: [`${say['what']}-feature`, `${say['what']}-feature-ring`] }));
        break;
      }
      // Some of a group: those of its figures, ringed (never all of them).
      case 'part-of': {
        // A part of a page of work: its first line, ringed (where the work starts; the reading doesn't say which).
        const lines = placed.surface?.id === say['whole'] ? placed.surface.lines : undefined;
        if (lines?.length && !at(say['part'])) {
          const l = lines[0];
          out.push(rect(`${say['part']}-ring`, l.x - 8, l.y - 9, l.w + 16, 18, 9, thing, [s.id], 'One part of it, not all.'));
          break;
        }
        const group = placed.members.get(say['whole']);
        if (!group || group.length < 2 || at(say['part'])) break;
        const some = group.slice(0, Math.min(group.length - 1, countOf(elements.get(say['part']))));
        const x0 = Math.min(...some.map((b) => b.x));
        const x1 = Math.max(...some.map((b) => b.x + b.w));
        out.push(rect(`${say['part']}-ring`, x0 - 6, some[0].y - 2, x1 - x0 + 12, some[0].h + 6, 14, thing, [s.id], 'Some of them, not all.'));
        break;
      }
      // Two in what happened, apart: a dotted divide between them (nothing passed between them).
      case 'apart': {
        const a = at(say['a']);
        const b = at(say['b']);
        if (!a || !b) break;
        const [l, r] = a.x < b.x ? [a, b] : [b, a];
        const x = (l.x + l.w + r.x) / 2;
        out.push(line(`${say['a']}-apart`, [x, Math.min(a.y, b.y) - 10], [x, FLOOR - 16], thing, [s.id], 'Between them: apart, possibly.'));
        break;
      }
      default:
        break;
    }
  }
  // What says nothing about anything in the event, and so wasn't drawn around it: a small scene of its own
  // beside it, each set of statements that go together on a side of its own (the right first).
  const cited = new Set(out.flatMap((e) => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : [])));
  // With no one in the event, an explanation about a thing in it has that thing in its own scene again.
  const alone = placed.event === THINGS_ALONE;
  const loose = ss.filter((s) => !cited.has(s.id) && namedIn(s, elements).length && (alone || !namedIn(s, elements).some((id) => placed.at.has(id))));
  // Asked for a cause, an explanation may have brought about what it is about: an open lead to the event says so, as possibly.
  const why = m.rep.statements.some((s) => s.say.p === 'question' && s.say.asks === 'cause');
  const besideEvent = (side: Side, set: readonly Statement[], lead: boolean): boolean => {
    const frame: Box = { x: side === 'right' ? SIDE.right.x0 + 24 : SIDE.left.x0, y: EVENT.y, w: SIDE[side].x1 - SIDE[side].x0 - 24, h: EVENT.h };
    const box: Box = { x: frame.x + 14, y: frame.y + 14, w: frame.w - 28, h: FLOOR - frame.y - 14 };
    const here = new Map([...elements].filter(([id]) => (lead && alone) || !placed.at.has(id)));
    const told: Told = { ss: set, elements: here, look, count: (id) => countOf(here.get(id)), words: m.words, ...(step ? { style: thing } : {}), id: 'base:possible' };
    const own = lead ? ownScene(told, box) : [];
    const scene = lead && !own.length ? arrange(told, box).els : own;
    const drawn = scene.length ? scene : byName(told, box);
    if (!drawn.length) return false;
    out.push(
      rect(`frame-${side}`, frame.x, frame.y, frame.w, frame.h, 14, STYLE.screen, ['base:possible'], 'A place of its own for the explanation, beside what happened.'),
      rect(`frame-${side}-edge`, frame.x, frame.y, frame.w, frame.h, 14, { role: 'subject', line: 'fine', dash: 'tentative' }, ['base:possible'], 'Its edge, dashed: all of it only possible.'),
      ...drawn,
    );
    if (lead && why && !step) {
      const [from, tip] = side === 'right' ? [frame.x - 4, placed.event.x + placed.event.w + 4] : [frame.x + frame.w + 4, placed.event.x - 4];
      const back = side === 'right' ? 7 : -7;
      const y = EVENT.y + EVENT.h / 2;
      // Said to have brought about something that happened: the lead is how that is drawn.
      const brought = set.filter((s) => s.say.p === 'causes' && m.rep.statements.some((x) => x.id === (s.say as { effect: string }).effect)).map((s) => s.id);
      out.push(
        line(`lead-${side}`, [from, y], [tip, y], STYLE.open, ['base:possible', ...brought], 'What might have brought it about: from the explanation to what happened.'),
        line(`lead-${side}-1`, [tip + back, y - 6], [tip, y], STYLE.fine, ['base:possible'], 'Towards what happened.'),
        line(`lead-${side}-2`, [tip + back, y + 6], [tip, y], STYLE.fine, ['base:possible'], 'Towards what happened.'),
      );
    }
    return true;
  };
  for (const set of apartSets(loose, elements)) {
    const side = (['right', 'left'] as const).find((x) => !taken.has(x));
    if (!side) break;
    if (besideEvent(side, set, true)) taken.add(side);
  }
  // What names something in the event and that no rule draws: the rest of what it names, by name alone.
  if (!out.length && ss.length) besideEvent('right', ss, false);
  // Someone the reading names and says nothing more of: left open, on the far side.
  if (!ss.length && !step) {
    const who = r.elements.find((e) => e.kind === 'presence');
    if (who) out.push(...person(who.id, (SIDE.right.x0 + SIDE.right.x1) / 2, FLOOR, 'standing', 0.8, [], 'Something not yet thought of: left open.', true));
  }
  return out;
}

export type InPlacePhase = 'event' | 'explore' | 'step' | 'close';

export interface InPlaceView {
  phase: InPlacePhase;
  /** The explanations in view, in order: one equal mark each (from `explore` on). */
  shown: readonly string[];
  /** The one drawn now (`explore` only). */
  focus: string | null;
  /** The viewer's own step (`step` only). */
  step?: { id: string; reading: Reading };
  /**
   * Readings held as thoughts beside the viewer, in order (CS3 v6, Lab): each the same small thought,
   * outside what happened. With none, nothing changes.
   */
  thoughts?: readonly string[];
  /**
   * Every reading that could be held, in the order of their seats (nearest the viewer first): each keeps
   * its own seat, so holding one more never moves the others. Without it, thoughts sit in their own order.
   */
  seating?: readonly string[];
}

/** A thought: one size for every one, so none outweighs another; room for three lines of the content's words. */
export const THOUGHT = { w: 164, h: 62, gap: 8 } as const;

/**
 * Where thoughts go: a column on the viewer's side and a row above what happened, all in the region of
 * what isn't known (they are possibilities), never inside what happened; nearest `to` first.
 */
export function thoughtCells(to: readonly [number, number]): Box[] {
  const x = AROUND.x + 12;
  const y = AROUND.y + 10;
  const column = Array.from({ length: 6 }, (_, k) => ({ x, y: y + k * (THOUGHT.h + THOUGHT.gap), w: THOUGHT.w, h: THOUGHT.h }));
  const row = Array.from({ length: 3 }, (_, k) => ({ x: x + (k + 1) * (THOUGHT.w + THOUGHT.gap), y, w: THOUGHT.w, h: THOUGHT.h }));
  const away = (b: Box) => Math.hypot(b.x + b.w / 2 - to[0], b.y + b.h / 2 - to[1]);
  return [...column, ...row].map((b, k) => ({ b, k })).sort((p, q) => away(p.b) - away(q.b) || p.k - q.k).map(({ b }) => b);
}

/**
 * The thoughts, each the same open shape (dashed: only possible) with two small dots towards the viewer,
 * and the reading's own words inside. The person's own words are never among them: a reading they wrote
 * is named by the content's caption.
 */
function depictThoughts(ids: readonly string[], placed: Placed, m: Meaning, seating?: readonly string[]): SceneElement[] {
  const viewer = m.rep.elements.find((e) => e.own);
  const at = viewer ? placed.at.get(viewer.id) : undefined;
  // Towards the viewer's head; with no viewer drawn, towards the left edge of what happened.
  const target: [number, number] = at ? [at.x + at.w / 2, at.y + 14] : [placed.event.x, placed.event.y + placed.event.h / 2];
  const cells = thoughtCells(target);
  return ids.flatMap((id, k) => {
    const seat = seating?.indexOf(id) ?? -1;
    const b = cells[seat >= 0 ? seat : k];
    if (!b) return [];
    const px = Math.min(Math.max(target[0], b.x), b.x + b.w);
    const py = Math.min(Math.max(target[1], b.y), b.y + b.h);
    const len = Math.hypot(target[0] - px, target[1] - py) || 1;
    const [dx, dy] = [(target[0] - px) / len, (target[1] - py) / len];
    const els: SceneElement[] = [
      rect(`thought-${id}`, b.x, b.y, b.w, b.h, 14, STYLE.open, [id], 'A thought beside the viewer: only possible, the same size as every other.'),
      circle(`thought-${id}-near`, px + dx * 8, py + dy * 8, 3.5, STYLE.hair, [id], 'Says it is a thought, and whose.'),
      circle(`thought-${id}-far`, px + dx * 17, py + dy * 17, 2, STYLE.hair, [id], 'Says it is a thought, and whose.'),
      kit.label(`thought-${id}-words`, id, [b.x + b.w / 2, b.y + 20], 'middle', [id], 'The reading, in the content’s own words.', { width: b.w - 20, tone: 'label-soft', names: [`thought-${id}`] }),
    ];
    const lead = els[0].id;
    return els.map((e, n) =>
      n === 0
        ? ({ ...e, enter: { effect: 'fade', why: 'A reading held beside the viewer.' }, exit: { effect: 'fade', why: 'It is no longer held.' } } as SceneElement)
        : ({ ...e, enter: { with: lead }, exit: { with: lead } } as SceneElement),
    );
  });
}

/** Named for the reading, entering together and leaving together, led by its first shape. */
function together(id: string, els: SceneElement[], entering: string): SceneElement[] {
  const named = els.map((e) => (e.kind === 'label' ? ({ ...e, id: `${id}:${e.id}`, names: (e.names ?? []).map((n) => `${id}:${n}`) } as SceneElement) : { ...e, id: `${id}:${e.id}` }));
  const lead = named.find((e) => e.kind !== 'label');
  if (!lead) return named;
  return named.map((e) =>
    e === lead
      ? ({ ...e, enter: { effect: 'fade', why: entering }, exit: { effect: 'fade', why: 'What was drawn here was a possibility, never what happened: it goes.' } } as SceneElement)
      : ({ ...e, enter: { with: lead.id }, exit: { with: lead.id } } as SceneElement),
  );
}

/**
 * The scene for one state. `as` names the composition when a caller needs one name for every situation
 * (a review's baselines, an exercise's visual source); by default each meaning is its own.
 */
export function composeInPlace(m: Meaning, view: InPlaceView, alt: string, as?: { id: string; version: number }): Composed {
  const { label, path } = kit;
  const placed = depictEvent(m);
  const explore = view.phase === 'explore';
  const focus = explore ? view.focus : null;
  const shown = view.phase === 'event' ? [] : view.shown.filter((id) => m.readings[id]);

  const planes: SceneElement[] = [
    // Its tint is the lightest that still sets it apart, so the possible lines drawn in it keep 3:1 against it (measured);
    // its edge, dotted, says it is closed.
    path('around', kit.roundedRect(AROUND.x, AROUND.y, AROUND.w, AROUND.h, 20), { role: 'mid', material: 'tonal', line: 'hair' }, ['base:possible'], 'What isn’t known: around what happened. Closed until an explanation is looked at.', {}, ['concept']),
    path('around-edge', kit.roundedRect(AROUND.x, AROUND.y, AROUND.w, AROUND.h, 20), { role: 'subject', line: 'fine', dash: 'tentative' }, ['base:possible'], 'Its edge: closed, and only possible.', {}, ['concept']),
    path('event', kit.roundedRect(placed.event.x, placed.event.y, placed.event.w, placed.event.h, 14), { role: 'ground', material: 'tonal', line: 'fine' }, ['base:observed'], 'What happened: solid, in the middle, the same in every state.', {}, ['concept']),
  ];
  const forms: SceneElement[] = [...placed.els];
  const around = focus ? together(focus, depictAround(m, m.readings[focus], placed), 'Another explanation is looked at: it is drawn around what happened, which stays as it is.') : [];
  forms.push(...around);
  // The caption names the drawn explanation, so it comes with it: one change, not two.
  const lead = around.find((e) => e.kind !== 'label')?.id;
  // The old caption goes at once (no exit), so two captions never overlap mid-change and the words are
  // always readable; the new one comes with its drawing.
  const captionChange = lead ? { enter: { with: lead } } : { enter: { effect: 'fade', why: 'Names the explanation now looked at.' } };
  if (view.phase === 'step' && view.step) forms.push(...together(view.step.id, depictAround(m, view.step.reading, placed, true), 'Their own next step, at their side: not an outcome.'));

  // Thoughts beside the viewer, where asked for: they take the marks' place.
  const thoughts = (view.thoughts ?? []).filter((id) => m.words[id]);
  if (thoughts.length) forms.push(...depictThoughts(thoughts, placed, m, view.seating));
  // One equal mark for each explanation in view; a ring on the one looked at.
  const step = 22;
  const x0 = AROUND.x + AROUND.w / 2 - ((shown.length - 1) * step) / 2;
  const markY = AROUND.y + AROUND.h - 14;
  if (!thoughts.length) shown.forEach((id, k) => forms.push(circle(`mark-${id}`, x0 + k * step, markY, 4, STYLE.mark, [id], 'One explanation in view: every one the same.')));
  const at = focus ? shown.indexOf(focus) : -1;
  if (at >= 0) forms.push({ ...circle('mark-ring', x0 + at * step, markY, 8, STYLE.fine, ['base:possible'], 'Which explanation is looked at now.'), moves: { why: 'It follows the explanation being looked at.' } });

  const labels: SceneElement[] = [
    label('observed-heading', 'heading', [placed.event.x + 14, placed.event.y + 24], 'start', ['base:observed'], 'Says the middle is what happened.', { tone: 'label', names: ['event'] }),
    label('observed-caption', 'observed', [IN_PLACE_FRAME.width / 2, AROUND.y + AROUND.h + 28], 'middle', ['base:observed'], 'Says what happened, in the exercise’s own words.', { width: 720 }),
    ...(shown.length || thoughts.length ? [label('possible-note', 'note', [IN_PLACE_FRAME.width / 2, AROUND.y + AROUND.h + 56], 'middle', ['base:possible'], 'Says these are possibilities, not information.', { width: 720, tone: 'label-soft' })] : []),
    ...(focus
      ? [{ ...label(`${focus}:caption`, focus, [IN_PLACE_FRAME.width / 2, AROUND.y + 30], 'middle', [focus], 'Names the explanation looked at.', { width: 620, names: ['around'] }), ...captionChange } as SceneElement]
      : []),
  ];
  const layers: Layer[] = [
    { id: 'planes', plane: 'mid', elements: planes },
    { id: 'forms', plane: 'subject', elements: forms },
    { id: 'labels', plane: 'annotation', elements: labels },
  ];
  return composeScene({ id: as?.id ?? `${m.id}.in-place`, version: as?.version ?? 1, theme: m.theme, size: IN_PLACE_FRAME, layers, alt, seed: m.id }, m.words);
}

/** What a meaning says that its pictures don't show: each drawable statement no element cites, and where it is said. */
export function notDrawn(m: Meaning): { where: string; statement: Statement }[] {
  const placed = depictEvent(m);
  const missing = (where: string, ss: readonly Statement[], els: readonly SceneElement[]) => {
    const cited = new Set(els.flatMap((e) => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : [])));
    return ss.filter((s) => drawable(s) && !cited.has(s.id)).map((statement) => ({ where, statement }));
  };
  return [
    ...missing('event', m.rep.statements.filter((s) => ESTABLISHED.includes(s.commitment)), placed.els),
    ...Object.entries(m.readings).flatMap(([id, r]) => missing(id, r.statements, depictAround(m, r, placed))),
  ];
}
