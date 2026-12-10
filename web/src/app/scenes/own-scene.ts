import type { RepElement, SceneElement, Statement, StyleRef } from '../shared/visual';
import { kit } from '../shared/visual';
import { Box, Pose, STYLE, bubble, card, circle, line, person, rect } from './objects';
import { drawPicture, pictureOf } from './pictures';

/**
 * A scene of its own (engine Stage 2, 2026-12-10): what an explanation says when none of it is about
 * anything the event drew, so there is nothing to draw it around. It is drawn beside the event, as a small
 * scene standing on the same floor, by rules for its predicates: things joining a thing, someone of a
 * group not there, one thing after another, someone at a place, one thing running past another.
 *
 * It stands in a frame whose dashed edge says that all of it is only possible, so what is in it can be drawn
 * plainly, and open (dashed) keeps one meaning inside: something that isn't there. For a step not yet taken,
 * all of it is drawn as intended. What no rule draws is shown by name alone, citing no statement, so it is
 * still reported as not drawn.
 * Nothing here names a domain: looks are open words, and one it doesn't know gets a named card.
 */
export interface Told {
  ss: readonly Statement[];
  elements: ReadonlyMap<string, RepElement>;
  look: (id: string) => string;
  count: (id: string) => number;
  words: Readonly<Record<string, string>>;
  /** How things are drawn when not plainly: a step, as intended. */
  style?: StyleRef;
  /** The one thing asked about: it stands out. */
  focus?: string;
  /** What something shown by name alone cites. */
  id: string;
}

/** The scene's own width, in its own units; drawn to fit the box it is given. */
const W = 250;

/** The elements a statement names. */
export function namedIn(s: Statement, elements: ReadonlyMap<string, unknown>): string[] {
  return Object.entries(s.say).flatMap(([k, v]) => (k === 'p' ? [] : Array.isArray(v) ? (v as string[]) : typeof v === 'string' ? [v] : [])).filter((id) => elements.has(id));
}

/** Statements that share no element with each other, apart: each set is one thing to show. */
export function apartSets(ss: readonly Statement[], elements: ReadonlyMap<string, unknown>): Statement[][] {
  const sets: { ids: Set<string>; ss: Statement[] }[] = [];
  for (const s of ss) {
    const ids = namedIn(s, elements);
    const touching = sets.filter((x) => ids.some((id) => x.ids.has(id)));
    const into = touching[0] ?? { ids: new Set<string>(), ss: [] };
    if (!touching.length) sets.push(into);
    for (const other of touching.slice(1)) {
      other.ids.forEach((id) => into.ids.add(id));
      into.ss.push(...other.ss);
      sets.splice(sets.indexOf(other), 1);
    }
    ids.forEach((id) => into.ids.add(id));
    into.ss.push(s);
  }
  return sets.map((x) => ss.filter((s) => x.ss.includes(s)));
}

/** A thing by its look, standing on y around x, about `w` wide, in one style; a card with its name when the look has no picture. */
export function thing(t: Pick<Told, 'look' | 'words'> & { style: StyleRef }, id: string, x: number, y: number, w: number, cites: readonly string[], why: string): SceneElement[] {
  const st = t.style;
  switch (t.look(id)) {
    case 'box':
      return [rect(`${id}-box`, x - w / 2, y - w, w, w, 4, st, cites, why), line(`${id}-tape`, [x, y - w], [x, y - w * 0.62], st.material ? STYLE.fine : st, cites, why)];
    case 'laptop':
      return [rect(`${id}-lid`, x - w * 0.42, y - w * 0.6, w * 0.84, w * 0.6 - 7, 5, st, cites, why), rect(`${id}-base`, x - w / 2, y - 6, w, 6, 3, st, cites, why)];
    case 'milestone':
      return [line(`${id}-pole`, [x, y], [x, y - w * 1.6], st.material ? STYLE.fine : st, cites, why), kit.path(`${id}-cloth`, `M${kit.r2(x)} ${kit.r2(y - w * 1.6)}L${kit.r2(x + w * 0.9)} ${kit.r2(y - w * 1.28)}L${kit.r2(x)} ${kit.r2(y - w * 0.96)}Z`, st, cites, why)];
    case 'deadline':
    case 'clock':
      return [circle(id, x, y - 15, 15, st, cites, why), line(`${id}-hand-1`, [x, y - 15], [x, y - 25], st, cites, why), line(`${id}-hand-2`, [x, y - 15], [x + 7, y - 11], st, cites, why)];
    case 'bubble':
      return bubble(id, x - w / 2, y - 44, w, 2, 'left', st, cites, why);
    case 'card':
    case 'entry':
      return card(id, x - w / 2, y - 32, w, 30, st, cites, why);
    default: {
      const p = pictureOf(t.look(id));
      return p ? drawPicture(p, id, x, y, Math.min(w, p.size), cites, why, st) : named(t, id, x, y, w, cites, why);
    }
  }
}

/** A card with the thing's name on it: there is no picture for it, so it says what it is. */
export function named(t: Pick<Told, 'words'> & { style: StyleRef }, id: string, x: number, y: number, w0: number, cites: readonly string[], why: string): SceneElement[] {
  const key = `el.${id}`;
  const w = Math.max(w0, Math.min(170, (t.words[key] ?? '').length * 8 + 28));
  return [
    rect(id, x - w / 2, y - 36, w, 36, 8, t.style, cites, why),
    ...(t.words[key] ? [kit.label(`${id}-name`, key, [x, y - 13], 'middle', cites, 'Says what it is: there is no picture for it.', { width: w - 12, names: [id], tone: 'label' })] : []),
  ];
}

/**
 * The statements, drawn inside `b` and standing on its floor. Empty when no rule draws any of them.
 */
export function ownScene(t: Told, b: Box): SceneElement[] {
  const k = Math.min(1, b.w / W);
  const floor = b.y + b.h;
  const x = (u: number) => b.x + u * k;
  const y = (v: number) => floor - v * k;
  // Things, what stands out among them, what holds them, lines, and what isn't there.
  const st = t.style ?? STYLE.surface;
  const key = t.style ?? STYLE.key;
  const plane = t.style ?? STYLE.plane;
  const ink = t.style ?? STYLE.fine;
  const gap = t.style ?? STYLE.open;
  const plain = { look: t.look, words: t.words, style: st };
  const figureAt = (id: string, px: number, pose: Pose, scale: number, cites: readonly string[], why: string, foot = floor) =>
    person(id, px, foot, pose, scale, cites, why).map((e) => (t.style && e.kind === 'shape' ? ({ ...e, style: t.style } as SceneElement) : e));
  const out: SceneElement[] = [];
  type Say = Record<string, string>;
  const all = (p: string) => t.ss.filter((s) => s.say.p === p).map((s) => ({ s, say: s.say as unknown as Say }));
  const figure = (id: string) => t.elements.get(id)?.kind === 'presence' && t.look(id) === 'figure';
  const up = (n: number, most: number) => Math.min(n, most);

  // Things joining a thing, put there by someone: what it already held, and past its edge, what is added.
  for (const { s, say } of all('joins').slice(0, 1)) {
    const before = all('part-of').filter((p) => p.say['whole'] === say['into']);
    const cardsOf = (id: string, n: number, v: number, style: StyleRef, cites: string[], why: string) => {
      for (let j = 0; j < n; j++) out.push(...card(`${id}-${j}`, x(112), y(v - j * 36), 118 * k, 28 * k, style, cites, why));
    };
    const had = up(before.reduce((n, p) => n + t.count(p.say['part']), 0), 3);
    const more = up(t.count(say['what']), 3);
    const edge = 132;
    const top = edge + had * 36 + 12;
    out.push(rect(say['into'], x(100), y(top), 142 * k, (top - edge) * k, 8, plane, [...before.map((p) => p.s.id), s.id], 'What it held, up to its edge.'));
    let row = 0;
    for (const p of before) {
      const n = up(t.count(p.say['part']), had - row);
      cardsOf(p.say['part'], n, top - 10 - row * 36, st, [p.s.id], 'What it already held.');
      row += n;
    }
    out.push(rect(`${say['into']}-more`, x(100), y(edge - 8), 142 * k, (more * 36 + 8) * k, 8, gap, [s.id], 'Past where its edge was.'));
    cardsOf(say['what'], more, edge - 14, key, [s.id], 'What is added.');
    if (figure(say['at'])) out.push(...figureAt(say['at'], x(28), 'pointing', 0.98 * k, [s.id], 'The one who adds it.'));
  }

  // A group, at their places or standing; one of them not there leaves a place empty among the others.
  for (const g of [...t.elements.values()].filter((e) => figure(e.id) && t.count(e.id) > 1 && t.ss.some((s) => namedIn(s, t.elements).includes(e.id))).slice(0, 1)) {
    const seat = all('located-in').find((p) => p.say['what'] === g.id && t.look(p.say['place']) === 'seat');
    const gone = all('absent').flatMap((a) => {
      const part = all('part-of').find((p) => p.say['part'] === a.say['what'] && p.say['whole'] === g.id);
      return part ? [a.s.id, part.s.id] : [];
    });
    if (!seat && !gone.length) continue;
    const n = up(t.count(g.id), 4);
    const empty = gone.length ? Math.floor(n / 2) : -1;
    // Four in two rows, so each is large enough to read.
    const cols = n > 3 ? 2 : n;
    const rows = Math.ceil(n / cols);
    const scale = (rows > 1 ? 0.8 : seat ? 0.86 : 0.95) * k;
    const step = cols > 1 ? (rows > 1 ? 116 : (W - 70) / (cols - 1)) : 0;
    for (let j = 0; j < n; j++) {
      const px = x((rows > 1 ? 50 : 26) + (j % cols) * step);
      const foot = floor - (rows - 1 - Math.floor(j / cols)) * 126 * k;
      const cites = j === empty ? gone : seat ? [seat.s.id] : gone;
      const why = j === empty ? 'One of them, not there: an empty place.' : 'One of them.';
      if (seat) {
        const h = 46 * scale;
        const [seatStyle, legStyle] = j === empty ? [gap, gap] : [st, ink];
        out.push(
          rect(`${g.id}-seat-${j}`, px - 20 * scale, foot - h, 50 * scale, 6 * scale, 2, seatStyle, cites, why),
          line(`${g.id}-seat-${j}-back`, [px - 20 * scale, foot - h - 56 * scale], [px - 20 * scale, foot], legStyle, cites, why),
          line(`${g.id}-seat-${j}-leg`, [px + 28 * scale, foot - h + 6 * scale], [px + 28 * scale, foot], legStyle, cites, why),
        );
      } else if (j === empty) out.push(kit.path(`${g.id}-place`, ellipse(px, foot - 5, 22 * k, 6 * k), gap, cites, why));
      if (j !== empty) out.push(...figureAt(`${g.id}-${j}`, px, seat ? 'seated' : 'standing', scale, cites, why, foot));
    }
  }

  // One thing and then another, along the ground; whoever waits for the second waits before both.
  for (const { s, say } of all('precedes').slice(0, 1)) {
    const wait = all('waiting').find((w) => w.say['for'] === say['b'] && figure(w.say['what']));
    out.push(line(`${say['a']}-way`, [x(0), floor], [x(W), floor], ink, [s.id], 'The order they come in, one after the other.'));
    if (wait) out.push(...figureAt(wait.say['what'], x(30), 'standing', 0.98 * k, [wait.s.id], 'Waiting for what comes after.'));
    const due = ['deadline', 'clock'].includes(t.look(say['a']));
    if (due) out.push(line(`${say['a']}-at`, [x(118), floor], [x(118), y(150)], t.style ?? STYLE.intended, [s.id], 'When it was due.'), ...thing({ ...plain, style: ink }, say['a'], x(118), y(150), 60 * k, [s.id], 'When it was due.'));
    else out.push(...thing(plain, say['a'], x(wait ? 112 : 60), floor - 2, 66 * k, [s.id], 'What comes first.'));
    out.push(...thing({ ...plain, style: key }, say['b'], x(200), floor - 1, 66 * k, [s.id], 'What comes after.'));
  }

  // Someone at a desk, and what is on it.
  for (const { s, say } of all('located-in').filter((p) => figure(p.say['what']) && t.count(p.say['what']) === 1 && t.look(p.say['place']) === 'desk').slice(0, 1)) {
    const on = all('located-in').filter((p) => p.say['place'] === say['place'] && p.say['what'] !== say['what']).slice(0, 2);
    const scale = 0.98 * k;
    out.push(
      rect(`${say['what']}-stool`, x(30) - 22 * scale, floor - 46 * scale, 48 * scale, 6, 3, st, [s.id], 'Where they sit.'),
      line(`${say['what']}-stool-leg`, [x(30), floor - 40 * scale], [x(30), floor], ink, [s.id], 'Where they sit.'),
      ...figureAt(say['what'], x(30), 'seated', scale, [s.id], 'The one who is there.'),
      rect(say['place'], x(82), y(82), 164 * k, 9 * k, 3, st, [s.id], 'Where they are.'),
      line(`${say['place']}-leg`, [x(232), y(73)], [x(232), floor], ink, [s.id], 'Where they are.'),
    );
    on.forEach((p, j) => out.push(...thing(plain, p.say['what'], x(on.length > 1 ? 128 + j * 70 : 160), y(82) - 1, (on.length > 1 ? 60 : 92) * k, [p.s.id], 'There with them.')));
  }

  // One thing running past another: each of the first drawn past the mark where the second ends.
  for (const { s, say } of all('exceeds').slice(0, 1)) {
    const n = up(t.count(say['a']), 4);
    const v0 = 124 + n * 20;
    const ends = 142;
    for (let j = 0; j < n; j++) out.push(rect(`${say['a']}-${j}`, x(4), y(v0 - j * 40), (236 - (j % 3) * 22) * k, 22 * k, 11 * k, key, [s.id], 'It goes past the mark.'));
    out.push(line(say['b'], [x(ends), y(v0 + 16)], [x(ends), y(v0 - n * 40 + 4)], ink, [s.id], 'The mark it goes past.'));
  }

  // Not there, and not one of a group: its empty place, named.
  for (const { s, say } of all('absent').filter((a) => t.count(a.say['what']) === 1 && !all('part-of').some((p) => p.say['part'] === a.say['what'])).slice(0, 1)) {
    const name = `el.${say['what']}`;
    const p = t.elements.get(say['what'])?.kind === 'presence' ? undefined : pictureOf(t.look(say['what']));
    if (p) {
      out.push(...drawPicture(p, `${say['what']}-place`, x(W / 2), floor - 40, p.size * 1.3 * k, [s.id], 'Where it would be: its outline, empty.', gap));
      continue;
    }
    out.push(kit.path(`${say['what']}-place`, ellipse(x(W / 2), floor - 60, 52 * k, 15 * k), gap, [s.id], 'Where it would be: empty.'));
    if (t.words[name]) out.push(kit.label(`${say['what']}-name`, name, [x(W / 2), floor - 22], 'middle', [s.id], 'Says what isn’t there.', { width: 140, names: [`${say['what']}-place`], tone: 'label' }));
  }
  return out;
}

/** The things said, by name alone: no rule draws what is said of them, so nothing is claimed. Never one said to be absent. */
export function byName(t: Told, b: Box): SceneElement[] {
  const absent = new Set(t.ss.filter((s) => s.say.p === 'absent').map((s) => (s.say as { what: string }).what));
  const ids = [...new Set(t.ss.flatMap((s) => namedIn(s, t.elements)))].filter((id) => !absent.has(id) && t.words[`el.${id}`]).slice(0, 3);
  const y0 = b.y + b.h / 2 + 18 - ((ids.length - 1) * 52) / 2;
  return ids.flatMap((id, j) => named({ words: t.words, style: t.style ?? STYLE.fine }, id, b.x + b.w / 2, y0 + j * 52, 110, [t.id], 'Something said here that has no picture yet: its name alone.'));
}

const ellipse = (cx: number, cy: number, rx: number, ry: number) => {
  const f = kit.r2;
  return `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx - rx)} ${f(cy)}Z`;
};
