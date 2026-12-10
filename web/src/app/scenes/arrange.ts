import type { SceneElement, Statement } from '../shared/visual';
import { kit } from '../shared/visual';
import { Box, STYLE, circle, line, person } from './objects';
import { Told, named, namedIn } from './own-scene';
import { MOVES, Picture, drawPicture, drawSpread, drawWarmth, pictureOf } from './pictures';

/**
 * Things arranged by what is said of them (2026-12-10): where each is (on, in, by), above or apart from
 * another, touching it, flowing from one to another, being part of one, and how it is. The arrangement
 * comes from the statements together, not from one rule each: what holds a thing is drawn under, around or
 * behind it, and what isn't held stands on the ground, side by side, in the order the statements need. A
 * place with no picture is the ground itself.
 *
 * A picture from elsewhere comes with no size or parts, so both come from what is said: a place is drawn
 * large and quiet, behind the things in it; the thing asked about stands out; what flows is drawn on its way.
 *
 * Nothing here names a domain. A thing with no picture is a card with its name, in its place.
 */
export interface Arranged {
  els: SceneElement[];
  at: Map<string, Box>;
}

const USED = ['located-in', 'form', 'above', 'apart', 'contact', 'flows', 'part-of', 'causes', 'holds'];
const SOLID = STYLE.fine;
/** How a thing can be, drawn by more than moving its points. */
const SPREAD_OR_WARM = ['melted', 'warm'];

export function arrange(t: Told & { phases?: readonly string[] }, b: Box): Arranged {
  const els: SceneElement[] = [];
  const at = new Map<string, Box>();
  type Say = Record<string, string>;
  const known = (id: string) => t.elements.has(id);
  const ss = t.ss.filter((s) => USED.includes(s.say.p) && namedIn(s, t.elements).length);
  const all = (p: string, ...args: string[]) => ss.filter((s) => s.say.p === p).map((s) => ({ s, say: s.say as unknown as Say })).filter(({ say }) => args.every((a) => known(say[a])));
  const kindOf = (id: string) => t.elements.get(id)?.kind;
  const isThing = (id: string) => kindOf(id) === 'object' || kindOf(id) === 'place';
  // A picture from elsewhere is only ever of a thing: a word for anything else may be some thing's name too.
  const pic = (id: string): Picture | undefined => {
    const p = pictureOf(t.look(id));
    if (!p?.plain) return p;
    return !isThing(id) ? undefined : kindOf(id) === 'place' ? { ...p, size: p.size * 1.8 } : p;
  };
  const figure = (id: string) => t.elements.get(id)?.kind === 'presence' && t.look(id) === 'figure';

  const located = all('located-in', 'what', 'place');
  const above = all('above', 'a', 'b');
  const apart = all('apart', 'a', 'b');
  const contact = all('contact', 'a', 'b');
  const flows = all('flows', 'what', 'from', 'to');
  const parts = all('part-of', 'part', 'whole').filter(({ say }) => !figure(say['whole']));
  const holding = all('holds', 'who', 'what').filter(({ say }) => figure(say['who']));
  const causes = all('causes', 'cause').filter(({ say }) => !known(say['effect']));
  const forms = all('form', 'what');

  // How one thing holds another: in it, on it, within it, or, for anything else, beside it.
  const holds = (id: string): 'in' | 'on' | 'room' | 'at' | 'beside' => {
    const p = pic(id);
    if (p?.plain && kindOf(id) === 'place') return 'at';
    if (p?.inside) return 'in';
    if (p?.room) return 'room';
    if (p?.top !== undefined || (!p && t.elements.get(id)?.kind === 'place')) return 'on';
    return 'beside';
  };
  // A name alone isn't drawn over a place's picture: it goes beside it.
  const held = located.filter(({ say }) => holds(say['place']) !== 'beside' && say['what'] !== say['place'] && (holds(say['place']) !== 'at' || !!pic(say['what']) || figure(say['what'])));
  const inIt = (id: string) => held.filter((h) => h.say['place'] === id).map((h) => h.say['what']);

  const mentioned = [...new Set([...located, ...above, ...apart, ...contact, ...flows, ...parts, ...causes, ...holding, ...forms].flatMap(({ s }) => namedIn(s, t.elements)))];
  // The one place with no picture that things are on, or go to, is the ground the rest stands on.
  const bases = mentioned.filter((id) => kindOf(id) === 'place' && !pic(id) && !held.some((h) => h.say['what'] === id) && (inIt(id).length || flows.some(({ say }) => say['to'] === id)));
  const base = bases.length === 1 ? bases[0] : undefined;
  // What isn't held by anything stands on the ground, in order.
  const offGround = new Set([...held.filter((h) => h.say['place'] !== base).map((h) => h.say['what']), ...flows.map((f) => f.say['what']), ...parts.map((p) => p.say['part']), ...above.map((x) => x.say['a']), ...holding.map((h) => h.say['what'])]);
  const ground = mentioned.filter((id) => id !== base && !offGround.has(id));
  if (!ground.length && !base) return { els, at };
  const under = (id: string, depth = 0): string => {
    const up = held.find((h) => h.say['what'] === id && h.say['place'] !== base)?.say['place'] ?? holding.find((h) => h.say['what'] === id)?.say['who'] ?? parts.find((h) => h.say['part'] === id)?.say['whole'];
    return up && up !== id && depth < 9 ? under(up, depth + 1) : id;
  };
  const beside = located.filter((x) => !held.includes(x));
  for (const [a, z] of [...beside.map(({ say }) => [say['what'], say['place']]), ...contact.map(({ say }) => [say['a'], say['b']]), ...apart.map(({ say }) => [say['a'], say['b']]), ...flows.map(({ say }) => [under(say['from']), under(say['to'])])]) {
    const [i, j] = [ground.indexOf(a), ground.indexOf(z)];
    if (i < 0 || j < 0 || i < j) continue;
    ground.splice(i, 1);
    ground.splice(j, 0, a);
  }

  // What a thing's picture says, by itself. What is said but not shown isn't cited, so it is reported: how it
  // is, unless drawn or written; what flows or is part of it, unless its own lines are drawn.
  const shown = (say: Say) => !!MOVES[say['feature']] || SPREAD_OR_WARM.includes(say['feature']) || !!t.words[`ft.${say['feature']}`];
  const also = new Map<string, string>();
  const said = (id: string): string[] => {
    const mine = [...located, ...causes, ...forms.filter(({ say }) => shown(say))].filter(({ s, say }) => namedIn(s, t.elements).includes(id) && (s.say.p !== 'form' || say['what'] === id)).map(({ s }) => s.id);
    if (also.has(id)) mine.push(also.get(id)!);
    return mine.length ? [...new Set(mine)] : [t.id];
  };
  const nameWidth = (id: string) => Math.max(84, Math.min(170, (t.words[`el.${id}`] ?? '').length * 8 + 28));
  const ROUND = 58;
  const isCard = (id: string) => !figure(id) && !pic(id) && !inIt(id).length;
  /** How much wider someone is for what they hold. */
  const handful = (id: string) => holding.filter(({ say }) => say['who'] === id).reduce((n, { say }) => Math.max(n, pic(say['what']) ? 46 : nameWidth(say['what']) + 20), 0);
  const widthOf = (id: string): number => {
    const own = figure(id) ? 52 + handful(id) : (pic(id)?.size ?? nameWidth(id));
    const on = holds(id) === 'in' ? 0 : inIt(id).reduce((n, x) => n + widthOf(x) + 14, 0);
    return Math.max(own, on + (holds(id) === 'on' ? 40 : 0));
  };
  const detail = parts.find(({ say }) => ground.includes(say['whole']));
  // Something flows out of the part: the part is shown up above, over what it flows to.
  const pours = !!detail && flows.some(({ say }) => say['from'] === detail.say['part'] && ground.indexOf(under(say['to'])) > ground.indexOf(detail.say['whole']));
  const gapAfter = (id: string, next: string): number => {
    const pair = (xs: { say: Say }[], x: string, y: string) => xs.some(({ say }) => [say[x], say[y]].includes(id) && [say[x], say[y]].includes(next));
    if (pair(contact, 'a', 'b')) return isCard(id) || isCard(next) ? 14 : -6;
    if (pair(beside, 'what', 'place')) return 10;
    if (pair(apart, 'a', 'b')) return 84;
    return flows.some(({ say }) => [under(say['from']), under(say['to'])].includes(id)) ? 64 : 30;
  };
  let total = ground.reduce((n, id, i) => n + widthOf(id) + (i + 1 < ground.length ? gapAfter(id, ground[i + 1]) : 0), 0) + (detail && !pours ? 2 * ROUND + 26 : 0);
  // A name can't be made smaller, so a card keeps its width.
  const cards = ground.filter(isCard).reduce((n, id) => n + widthOf(id), 0);
  // Drawn larger when there is room, unless someone is there: people keep their size.
  const tall = Math.max(1, ...ground.map((id) => (pic(id)?.h ?? 0) * widthOf(id) + (pic(id)?.raised ?? 0) + Math.max(0, ...inIt(id).map((x) => (pic(x)?.h ?? 0) * widthOf(x))) + above.filter(({ say }) => say['b'] === id).reduce((n, { say }) => n + (pic(say['a'])?.h ?? 0) * widthOf(say['a']) + 34, 0)));
  const roomFor = Math.min(ground.some(figure) || detail ? 1 : 1.5, (b.h * 0.8) / tall);
  const k = Math.max(0.3, Math.min(roomFor, (b.w - cards) / Math.max(1, total - cards)));
  const drawnWidth = (id: string) => widthOf(id) * (isCard(id) ? 1 : k);
  total = cards + (total - cards) * k;

  // A word under a thing says how it is, when that isn't drawn: room is kept for it.
  const wordFor = (id: string) => forms.find(({ say }) => say['what'] === id && !MOVES[say['feature']] && !SPREAD_OR_WARM.includes(say['feature']));
  const floor = b.y + b.h - (base ? 34 : 4) - (forms.some(({ say }) => wordFor(say['what']) && !(detail && say['what'] === detail.say['part'])) && !base ? 18 : 0);
  const word = (id: string, x: number, y: number, names: string[]) => {
    const w = wordFor(id);
    const key = w && `ft.${w.say['feature']}`;
    if (key && t.words[key]) els.push(kit.label(`${id}-how`, key, [x, base && at.has(id) && !parts.some(({ say }) => say['part'] === id) ? at.get(id)!.y - 10 : y], 'middle', [w.s.id], 'How it is, in a word.', { width: 130, names, tone: 'label' }));
  };
  const later = (s: Statement) => !!t.phases && t.phases.length > 1 && !!s.phases?.length && !s.phases.includes(t.phases[0]);
  const addTo = (id: string, drawn: SceneElement[]) => {
    const shapes = drawn.map((e) => (t.style && e.kind === 'shape' ? ({ ...e, style: t.style } as SceneElement) : e));
    els.push(...shapes);
    return shapes.filter((e) => e.kind !== 'label').map((e) => e.id);
  };

  /** One thing, standing at (x, y), with what it holds; returns how high it reaches. */
  const draw = (id: string, x: number, y: number, inside?: Picture, room?: number): number => {
    const drawn = at.get(id);
    if (drawn) return drawn.y;
    const cites = said(id);
    const w = room ?? drawnWidth(id);
    const p = pic(id);
    const how = forms.find(({ say }) => say['what'] === id);
    const feature = how?.say['feature'] ?? '';
    const kids = inIt(id);
    const box = (top: number, ww = w) => {
      at.set(id, { x: x - ww / 2, y: top, w: ww, h: y - top });
      return top;
    };
    if (figure(id)) {
      const scale = 0.95 * Math.max(Math.min(k, 1), 0.7);
      const hand = holding.find(({ say }) => say['who'] === id);
      if (hand && !at.has(hand.say['what'])) {
        x -= (handful(id) * Math.min(k, 1)) / 2;
        addTo(id, person(id, x, y, 'holding', scale, [...cites, hand.s.id], 'A person there, holding something.'));
        const what = hand.say['what'];
        const q = pic(what);
        const [hx, hy] = [x + 62 * scale, y - 112 * scale];
        if (q) {
          // As tall as can be held, its middle at the hand.
          const ww = Math.min(q.size, 46 / q.h, 46) * scale;
          addTo(what, drawPicture(q, what, hx, hy + (q.h * ww) / 2, ww, [hand.s.id], 'What is held.'));
          at.set(what, { x: hx - ww / 2, y: hy - (q.h * ww) / 2, w: ww, h: q.h * ww });
        } else draw(what, Math.min(hx + 4 + nameWidth(what) / 2, b.x + b.w - nameWidth(what) / 2), hy + 18);
        return box(y - 168 * scale);
      }
      addTo(id, person(id, x, y, contact.some(({ say }) => say['a'] === id) ? 'walking' : 'standing', scale, cites, 'A person there.'));
      return box(y - 168 * scale);
    }
    // Spread out where it is, with what it was before above it.
    if (feature === 'melted') {
      const n = Math.min(3, t.count(id));
      if (how && later(how.s) && p) {
        const each = Math.min(p.size * k, w);
        const [x0, y0] = inside?.inside ? [x, y + inside.inside.rim * (room ?? w) - 2] : [x, y - 10];
        for (let i = 0; i < n; i++) els.push(...drawPicture(p, `${id}-was-${i}`, x0 + (i - (n - 1) / 2) * (each + 5), y0, each, [how.s.id], 'As it was before: only its outline.', STYLE.open));
      }
      addTo(id, drawSpread(inside, id, x, y, room ?? w * 1.2, cites, 'Spread out, as it is now.'));
      return box(y - 40);
    }
    if (p) {
      const top = y - p.h * w - (p.raised ?? 0) * k;
      const foot = y - (p.raised ?? 0) * k;
      // What is in it, showing over its edge, behind its side.
      if (p.inside) for (const kid of kids.filter((c) => !forms.some(({ say }) => say['what'] === c && say['feature'] === 'melted'))) {
        const n = Math.min(3, t.count(kid));
        const q = pic(kid);
        const each = q ? q.size * k : 34;
        for (let i = 0; i < n; i++) if (q) addTo(kid, drawPicture(q, `${kid}-${i}`, x + (i - (n - 1) / 2) * (each + 4), foot + p.inside.rim * w + each * 0.45, each, said(kid), 'In it.'));
        if (!q) draw(kid, x, foot + p.inside.rim * w + 12);
      }
      const move = MOVES[feature]?.(p);
      if (move && how && later(how.s)) els.push(...drawPicture(p, `${id}-was`, x, foot, w, [how.s.id], 'As it was before: only its outline.', STYLE.open));
      const ids = addTo(id, drawPicture(p, id, x, foot, w, cites, 'A thing there, as it is.', !p.plain ? undefined : id === t.focus ? STYLE.key : kindOf(id) === 'place' ? STYLE.plane : undefined, move));
      box(top);
      if (p.inside) for (const kid of kids.filter((c) => forms.some(({ say }) => say['what'] === c && say['feature'] === 'melted'))) draw(kid, x, foot, p, w);
      if (p.top !== undefined) spreadOver(kids, x, foot - p.top * w, w);
      if (holds(id) === 'at') spreadOver(kids, x, foot, w);
      if (p.room) spreadOver(kids, x - w * 0.14, foot - 3, w * 0.6);
      if (feature === 'warm') addTo(id, drawWarmth(id, p.room ? x - w * 0.14 : x, p.room ? top + 62 : top - 6, [how!.s.id], 'Warmth, rising.'));
      word(id, x, foot + 22, ids);
      return top;
    }
    // No picture: a place things stand on is a block with its name; anything else, a card.
    if (id !== base && holds(id) === 'on' && kids.length) {
      const ids = addTo(id, [kit.path(`${id}-block`, kit.roundedRect(x - w / 2, y - 40, w, 40, 4), STYLE.plane, cites, 'Where things are: named, for there is no picture of it.')]);
      if (t.words[`el.${id}`]) els.push(kit.label(`${id}-name`, `el.${id}`, [x, y - 15], 'middle', cites, 'Says where this is.', { width: w - 10, names: ids, tone: 'label' }));
      box(y - 40);
      spreadOver(kids, x, y - 40, w);
      word(id, x, y + 18, ids);
      return y - 40;
    }
    els.push(...named({ words: t.words, style: t.style ?? SOLID }, id, x, y, Math.min(w, 170), cites, 'Something with no picture, in its place.'));
    if (feature === 'warm') addTo(id, drawWarmth(id, x, y - 44, [how!.s.id], 'Warmth, rising.'));
    word(id, x, y + 18, [id]);
    return box(y - 36, nameWidth(id));
  };
  /** Several things side by side on one place. */
  const spreadOver = (ids: readonly string[], x: number, y: number, w: number): void => {
    ids.forEach((id, i) => draw(id, x + (i - (ids.length - 1) / 2) * (w / Math.max(1, ids.length)), y));
  };

  if (base) {
    const cites = said(base);
    const ids = addTo(base, [kit.path(`${base}-ground`, kit.roundedRect(b.x, floor, b.w, 30, 4), STYLE.plane, cites, 'Where it is: the ground the rest stands on, named, for there is no picture of it.')]);
    if (t.words[`el.${base}`]) els.push(kit.label(`${base}-name`, `el.${base}`, [b.x + b.w / 2, floor + 20], 'middle', cites, 'Says where this is.', { width: b.w - 20, names: ids, tone: 'label' }));
    at.set(base, { x: b.x, y: floor, w: b.w, h: 30 });
  }
  let x = b.x + (b.w - total) / 2;
  ground.forEach((id, i) => {
    const w = drawnWidth(id);
    draw(id, x + w / 2, floor);
    x += w + (i + 1 < ground.length ? gapAfter(id, ground[i + 1]) * k : 0);
  });

  // Above another: straight over it, clear of it.
  for (const { s, say } of above) {
    const below = at.get(say['b']);
    if (!below || at.has(say['a']) || say['a'] === say['b']) continue;
    also.set(say['a'], s.id);
    draw(say['a'], below.x + below.w / 2, Math.max(b.y + (pic(say['a'])?.h ?? 0.2) * drawnWidth(say['a']) + 16, below.y - (flows.some((f) => [f.say['from'], f.say['to']].includes(say['a'])) ? 72 : 34)));
  }
  // A part of one: looked at closely, in a circle beside it.
  if (detail) {
    const { s, say } = detail;
    const whole = at.get(say['whole']);
    const part = say['part'];
    if (whole && !at.has(part)) {
      const r = ROUND * Math.max(k, 0.85);
      const [cx, cy] = [b.x + b.w - r - 2, pours ? b.y + r + 2 : floor - r - 70];
      const how = forms.find((f) => f.say['what'] === part);
      const p = pic(part);
      const from: [number, number] = [whole.x + whole.w * 0.5, isCard(say['whole']) ? whole.y : whole.y + whole.h * 0.75];
      els.push(
        line(`${part}-from-1`, from, [cx - r * 0.75, cy - r * 0.66], STYLE.hair, [s.id], 'A part of it, looked at closely.'),
        line(`${part}-from-2`, from, [cx - r * 0.6, cy + r * 0.8], STYLE.hair, [s.id], 'A part of it, looked at closely.'),
        circle(`${part}-close`, cx, cy, r, STYLE.screen, [s.id], 'A part of it, looked at closely.'),
        circle(`${part}-close-edge`, cx, cy, r, STYLE.fine, [s.id], 'A part of it, looked at closely.'),
      );
      const ids = [`${part}-close`];
      const cites = [s.id, ...(how ? [how.s.id] : [])];
      if (p) {
        const w = Math.min(p.size, r * 1.1);
        const move = how && MOVES[how.say['feature']]?.(p);
        if (move) els.push(...drawPicture(p, `${part}-was`, cx, cy + (p.h * w) / 2, w, [how!.s.id], 'As it would be.', STYLE.open));
        ids.push(...addTo(part, drawPicture(p, part, cx, cy + (p.h * w) / 2, w, cites, 'The part of it.', undefined, move)));
      }
      if (t.words[`el.${part}`]) els.push(kit.label(`${part}-name`, `el.${part}`, p ? [cx, cy + r + 20] : [cx, wordFor(part) ? cy - 4 : cy + 5], 'middle', cites, 'Which part of it.', { width: 2 * r - 8, names: ids, tone: 'label' }));
      word(part, cx, p ? cy + r + 40 : cy + 17, ids);
      at.set(part, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r });
    }
  }
  // Touching: short marks where they meet.
  for (const { s, say } of contact) {
    const [p, q] = [at.get(say['a']), at.get(say['b'])];
    if (!p || !q) continue;
    const [mx, my] = [Math.max(q.x + 4, p.x + p.w + 14), q.y - 4];
    for (const [i, [dx, dy]] of ([[-12, -10], [0, -16], [12, -10]] as const).entries()) els.push(line(`${say['a']}-${say['b']}-touch-${i}`, [mx + dx * 0.5, my + dy * 0.4], [mx + dx * 1.3, my + dy * 1.3], STYLE.fine, [s.id], 'Where they touch.'));
  }
  // Apart: a dotted line across the space between.
  for (const { s, say } of apart) {
    const [p, q] = [at.get(say['a']), at.get(say['b'])];
    if (p && q) els.push(line(`${say['a']}-apart`, [p.x + p.w + 8, floor - 20], [q.x - 8, floor - 20], STYLE.open, [s.id], 'Away from each other.'));
  }
  // Flowing: from one to the other, three lines side by side, with its name.
  for (const { s, say } of flows) {
    const [p, q] = [at.get(say['from']), at.get(say['to'])];
    if (!p || !q || say['from'] === say['to']) continue;
    // Side by side: across from one to the other. One over the other: straight up or down.
    const right = q.x >= p.x;
    const over = p.x < q.x + q.w && q.x < p.x + p.w;
    // Straight down the middle of what they share, when one is over the other.
    const shared = (Math.max(p.x, q.x) + Math.min(p.x + p.w, q.x + q.w)) / 2;
    const [px, qx] = p.w > 2 * q.w || q.w > 2 * p.w ? [shared, shared] : [p.x + p.w / 2, q.x + q.w / 2];
    const up = q.y < p.y;
    const [x0, y0] = over ? [px, up ? p.y - 8 : p.y + p.h + 8] : [right ? p.x + p.w + 8 : p.x - 8, p.y + Math.min(p.h, pic(say['from'])?.h && !pic(say['from'])!.plain ? pic(say['from'])!.h * p.w : p.h) / 2];
    const [x1, y1] = over ? [qx, up ? q.y + q.h + 8 : q.y - 8] : [right ? q.x - 8 : q.x + q.w + 8, q.y + q.h / 2];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 24) continue;
    const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
    const ids: string[] = [];
    // Something with a picture is drawn on its way, three times over, beside an arrow.
    const going = pic(say['what']);
    if (going?.plain) {
      const each = Math.min(20, len / 3 - 4, (len / 3 - 4) / going.h);
      for (const i of [0, 1, 2]) {
        const [gx, gy] = [x0 + (x1 - x0) * ((i + 0.5) / 3), y0 + (y1 - y0) * ((i + 0.5) / 3)];
        addTo(say['what'], drawPicture(going, `${say['what']}-${i}`, gx, gy + (going.h * each) / 2, each, [s.id], 'On its way from one to the other.'));
      }
      const side = 18;
      const [a0, a1]: [number, number][] = [[x0 - uy * side, y0 + ux * side], [x1 - uy * side, y1 + ux * side]];
      els.push(line(`${say['what']}-way`, a0, a1, STYLE.fine, [s.id], 'Which way it goes.'));
      for (const a of [-1, 1]) els.push(line(`${say['what']}-way-head-${a + 1}`, [a1[0] - ux * 7 - uy * 5 * a, a1[1] - uy * 7 + ux * 5 * a], a1, STYLE.fine, [s.id], 'Which way it goes.'));
      continue;
    }
    for (const i of [-1, 0, 1]) {
      const [ox, oy] = [-uy * 11 * i, ux * 11 * i];
      const tip: [number, number] = [x1 + ox, y1 + oy];
      const mine = [line(`${say['what']}-flow-${i + 1}`, [x0 + ox, y0 + oy], tip, { role: 'subject', line: 'regular' }, [s.id], 'Going from one to the other.')];
      if (!i) for (const a of [-1, 1]) mine.push(line(`${say['what']}-flow-head-${a + 1}`, [tip[0] - ux * 9 - uy * 6 * a, tip[1] - uy * 9 + ux * 6 * a], tip, { role: 'subject', line: 'regular' }, [s.id], 'Which way it goes.'));
      els.push(...mine);
      ids.push(...mine.map((e) => e.id));
    }
    // Beside the lines where they slope, above both ends where they don't.
    const key = `el.${say['what']}`;
    const slope = Math.abs(uy) >= 0.35;
    const spot: [number, number] = slope ? [(x0 + x1) / 2 + uy * 22, (y0 + y1) / 2 - ux * 22 + 5] : [(x0 + x1) / 2, Math.min(p.y, q.y, y0 - 11, y1 - 11) - 12];
    if (t.words[key]) els.push(kit.label(`${say['what']}-name`, key, spot, !slope ? 'middle' : uy > 0 ? 'start' : 'end', [s.id], 'What goes from one to the other.', { width: 110, names: ids, tone: 'label' }));
  }
  return { els, at };
}
