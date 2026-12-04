import { kit } from '../../../../shared/visual';
import type { Predicate, RepElement, Representation, SceneElement, Statement } from '../../../../shared/visual';
import { Box, Pose, STYLE, Variant, bubble, calendar, card, chair, circle, dayPassing, desk, device, deviceDown, flag, laptop, line, parcel, person, progress, reachOffset, rect, withSupported } from '../objects';

/**
 * Visual Lab, experimental (2026-12-01): scenes generated from meaning. A situation is given as the
 * engine's own contract (S12 `Representation`: elements, and statements each held as reported,
 * implied, possible, inferred or unknown), with one more thing beside it: each possible reading's
 * own statements. The generator draws:
 *
 * - **what happened** from the reported and implied statements alone;
 * - **each reading** from its possible statements alone, one scene per reading;
 * - **never** an inferred statement, a denied one, or a predicate only interpreters propose;
 * - a reading with nothing drawable, or a presence absent, **open**: a dashed silhouette.
 *
 * How a thing looks is an open word beside the meaning (`looks`), resolved against what the stage
 * can draw: prepared artwork where it is approved, procedural shapes otherwise, and a plain stand-in
 * for a look it doesn't know (never a failure). Poses, places and arrangements come from the
 * predicates, not from the situation: who holds what, who sits where, who moves, what joins what,
 * what comes after what, what exceeds what. Every element cites the statement it draws, so what is
 * drawn can be traced, and what isn't is reported (`coverage`).
 *
 * Nothing here names a domain (a test runs the engine's domain-word audit on this file), so it can
 * move into the engine when its output has been judged.
 */

/** A possible reading's own content: what would be so if it were the explanation. */
export interface Reading {
  elements: readonly RepElement[];
  statements: readonly Statement[];
  /** Looks for the reading's own elements. */
  looks?: Readonly<Record<string, string>>;
  /**
   * Who offers it: reviewed content (an exercise's readings), the text itself (an option it gives), or
   * the AI (a suggestion the text doesn't make). The stage never shows one as another.
   */
  origin?: 'content' | 'text' | 'ai-suggested';
}

export interface Meaning {
  id: string;
  name: string;
  theme: string;
  /** What happened, the questions it leaves, and the alternatives offered (S12 contract). */
  rep: Representation;
  /** How each element can be seen: an open word. */
  looks: Readonly<Record<string, string>>;
  /** The alternatives' options, each with its own content; the last may be left open. */
  readings: Readonly<Record<string, Reading>>;
  /** The reading held from the start. */
  first: string;
  /** Words, by content key (element ids, reading ids, and the stage's own keys). */
  words: Readonly<Record<string, string>>;
  /** How many statements of what happened never reached the representation (an interpreter's gaps): the side then says so rather than look empty. */
  gaps?: number;
}

/** Statements drawn: what the source holds, or offers as possible. Never interpreters' additions. */
const DRAWN: ReadonlySet<string> = new Set(['reported', 'implied', 'possible']);
const INTERPRETERS_ONLY: ReadonlySet<string> = new Set(['notices', 'expects', 'intends', 'releases', 'late']);
export const drawable = (s: Statement) => DRAWN.has(s.commitment) && !INTERPRETERS_ONLY.has(s.say.p);

/**
 * Looks the stage can draw. Any other look gets a plain stand-in. What each picture shows, in words an
 * interpreter is told, is kept with the prompt (interpret/forms.ts `LOOK_MEANINGS`), so this file names no domain.
 */
export const KNOWN_LOOKS: readonly string[] = ['figure', 'handheld', 'laptop', 'box', 'desk', 'seat', 'board', 'card', 'bar', 'clock', 'bubble', 'mark', 'notice', 'deadline', 'milestone'];

type P = Predicate['p'];
type Say<K extends P> = Extract<Predicate, { p: K }>;

/** The reading being drawn: its statements, elements and looks, and where it is drawn. */
class Draft {
  readonly out: SceneElement[] = [];
  /** The statements a reading's own may refer to (the base's), never drawn from here: only read for what they are about. */
  context: readonly Statement[] = [];
  readonly floor: number;
  constructor(
    readonly b: Box,
    readonly ss: readonly Statement[],
    readonly elements: ReadonlyMap<string, RepElement>,
    readonly looks: Readonly<Record<string, string>>,
  ) {
    this.floor = b.y + b.h - 2;
  }
  look(id: string): string {
    return this.looks[id] ?? (this.elements.get(id)?.kind === 'presence' ? 'figure' : 'thing');
  }
  /**
   * Drawn as a person: a presence whose look is a figure. A presence with another look (an animal, an
   * organisation) is never given a person's shape: it is drawn as a thing, a named stand-in.
   */
  figure(id: string): boolean {
    return this.elements.get(id)?.kind === 'presence' && this.look(id) === 'figure';
  }
  count(id: string): number {
    const c = this.elements.get(id)?.count;
    return typeof c === 'number' ? c : c === 'many' ? 3 : c === 'several' ? 3 : 1;
  }
  all<K extends P>(p: K): { s: Statement; say: Say<K> }[] {
    return this.ss.filter((s) => s.say.p === p).map((s) => ({ s, say: s.say as Say<K> }));
  }
  one<K extends P>(p: K, test: (say: Say<K>) => boolean = () => true) {
    return this.all(p).find((x) => test(x.say));
  }
  add(els: SceneElement[]) {
    this.out.push(...els);
  }

  // Zones of the box a rule may claim, so rules that draw into one scene never draw over each other.
  // A rule that finds none of its zones free draws nothing, and its statement is listed as not drawn.
  private readonly taken = new Set<Zone>();
  claim(...zones: Zone[]): void {
    for (const z of zones) this.taken.add(z);
  }
  take(...prefs: Zone[]): { x: number; floor: number } | undefined {
    const z = prefs.find((p) => !this.taken.has(p));
    if (!z) return undefined;
    this.taken.add(z);
    const [row, col] = z.split('-') as ['floor' | 'top', 'left' | 'mid' | 'right'];
    return { x: this.b.x + this.b.w * { left: 0.22, mid: 0.5, right: 0.78 }[col], floor: row === 'floor' ? this.floor : this.b.y + 84 };
  }
}

type Zone = `${'floor' | 'top'}-${'left' | 'mid' | 'right'}`;

// ---------- Things, by their look ----------

/** The words of the meaning being drawn (set while it draws), so a card can be as wide as its name. */
let WORDS: Readonly<Record<string, string>> = {};
/** About how wide an element's name runs on a card: its words, or its id when it has none. */
const NAME_WIDTH = (id: string) => (WORDS[`el.${id}`] ?? id).length * 7 + 26;
function withWords<T>(words: Readonly<Record<string, string>>, draw: () => T): T {
  const was = WORDS;
  WORDS = words;
  try {
    return draw();
  } finally {
    WORDS = was;
  }
}

/** A figure's name above its head, in the text's words, naming the figure's shapes: told apart from the others in the scene. */
function nameAbove(id: string, els: readonly SceneElement[], x: number, y: number, cites: readonly string[]): SceneElement {
  return kit.label(`${id}-who`, nameKey(id), [x, y], 'middle', cites, 'Says who this is, in the words of the text: there is more than one person here.', { width: 120, tone: 'label-soft', names: els.filter((e) => e.kind !== 'label').map((e) => e.id) });
}

/** Content keys the stage writes: an element's own words (meaningOf gives them), and a feature's. */
export const nameKey = (id: string) => `el.${id}`;
export const featureKey = (word: string) => `ft.${word}`;

/**
 * A thing the stage has no picture for: a plain card with its own name on it, in the text's words. It
 * says what it is rather than pretending to show it; the coverage lists it as a stand-in.
 */
function standIn(id: string, x: number, y: number, w0: number, h: number, cites: readonly string[], why: string, open = false, of = id): SceneElement[] {
  // As wide as its name needs (the name is the element's own words, a few at most), centred where it was asked.
  const w = Math.max(w0, Math.min(150, NAME_WIDTH(of)));
  x -= (w - w0) / 2;
  return [
    rect(id, x, y, w, h, 8, open ? STYLE.open : STYLE.plane, cites, why),
    kit.label(`${id}-name`, nameKey(of), [x + w / 2, h > 60 ? y + 22 : y + h / 2 + 5], 'middle', cites, 'Names it: there is no picture for it, so the card says what it is.', { width: Math.max(40, w - 10), names: [id], tone: 'label' }),
  ];
}

/**
 * A thing by its look, standing on `floor` around x, about `w` wide; a stand-in when there's no picture.
 * `of`: the element it is one of, when several are drawn (its look and its name are that element's).
 */
function thing(d: Draft, id: string, x: number, floor: number, w: number, cites: readonly string[], why: string, open = false, of = id): SceneElement[] {
  // A place is never drawn as an object's picture (a shop as a parcel): it is named instead.
  const look = d.elements.get(of)?.kind === 'place' ? 'place' : d.look(of);
  if (look === 'box') return parcel(id, x, floor - 2, w, cites, why, open);
  if (look === 'laptop' && !open) return laptop(id, x - w / 2, floor, w, cites, why);
  if (look === 'bubble') return bubble(id, x - w / 2, floor - 40, w, 2, 'left', open ? STYLE.open : STYLE.key, cites, why);
  if (look === 'card') return card(id, x - w / 2, floor - 34, w, 30, open ? STYLE.open : STYLE.surface, cites, why);
  if (look === 'handheld' && !open) return device(id, x - w / 4, floor - w, w / 2, w, cites, why).els;
  return standIn(id, x - w / 2, floor - 30, w, 30, cites, why, open, of);
}

/** A group of `n` people, small, side by side over [x0, x1]. Up to 6 are drawn; past that, the text's own words for them above. */
function group(d: Draft, id: string, x0: number, x1: number, floor: number, n: number, cites: readonly string[], why: string): void {
  const shown = Math.min(n, 6);
  const step = shown > 1 ? (x1 - x0) / (shown - 1) : 0;
  const variants: (Variant | undefined)[] = [undefined, 'b', 'c'];
  for (let k = 0; k < shown; k++) d.add(person(`${id}-${k}`, x0 + k * step, floor, 'standing', 0.72, cites, why, false, variants[k % 3]));
  if (n > shown) d.add([kit.label(`${id}-count`, nameKey(id), [(x0 + x1) / 2, floor - 146], 'middle', cites, 'How many: more than are drawn, in the words of the text.', { width: x1 - x0 + 40, tone: 'label-soft' })]);
}

// ---------- A reading ----------

/**
 * The presence a reading is about: one its statements say something of (not only that it is a part of
 * a whole), that isn't the viewer; else any presence named; the viewer last. So "two of the five came"
 * is about the two who came, not the five invited.
 */
function actorOf(d: Draft): string | undefined {
  const presences = [...d.elements.values()].filter((e) => d.figure(e.id));
  const named = (id: string) => d.ss.some((s) => Object.values(s.say).includes(id));
  const acting = (id: string) => d.ss.some((s) => s.say.p !== 'part-of' && Object.values(s.say).includes(id));
  return presences.find((e) => !e.own && acting(e.id))?.id ?? presences.find((e) => !e.own && named(e.id))?.id ?? presences.find((e) => named(e.id))?.id;
}

/** A presence's pose, from what it does. */
function poseOf(d: Draft, a: string): Pose {
  if (d.one('joins', (x) => x.at === a)) return 'pointing';
  if (d.one('holds', (x) => x.who === a && d.look(x.what) === 'handheld')) return 'holding';
  if (d.one('located-in', (x) => x.what === a && ['desk', 'seat'].includes(d.look(x.place)))) return 'seated';
  if (d.one('passes', (x) => x.mover === a)) return 'walking';
  return 'standing';
}

/** Draws one reading of a meaning inside `b`: its possible statements, and nothing else. */
export function depictReading(m: Meaning, option: string, b: Box): SceneElement[] {
  const r = m.readings[option];
  const elements = new Map([...m.rep.elements, ...r.elements].map((e) => [e.id, e]));
  const d = new Draft(b, r.statements.filter(drawable), elements, { ...m.looks, ...r.looks });
  d.context = m.rep.statements;
  const out = withWords(m.words, () => withSupported(extrasOf(d), () => drawSet(d, option, r.elements, true)));
  return out.length ? out : cannotDraw(option, b);
}

/** The content key of the note shown where something is said but nothing of it can be drawn yet. */
export const CANNOT_DRAW = 'cannot-draw';

/**
 * Said, but nothing of it drawable: a note that says so, never a blank that looks like nothing was
 * said, and never the open silhouette, which means nothing is known. It cites only the reading, so the
 * statements stay listed as not drawn.
 */
function cannotDraw(id: string, b: Box): SceneElement[] {
  return [
    rect(`${id}-nothing`, b.x + 40, b.y + b.h / 2 - 34, b.w - 80, 68, 10, STYLE.open, [id], 'Something is said here that has no picture yet.'),
    kit.label(`${id}-nothing-note`, CANNOT_DRAW, [b.x + b.w / 2, b.y + b.h / 2 + 5], 'middle', [id], 'Says there is no picture for this yet, and where to find what isn’t drawn.', { width: b.w - 100, names: [`${id}-nothing`], tone: 'label-soft' }),
  ];
}

/**
 * What the statements support, of the things prepared figures bring: a seat when someone is at a desk
 * or a seat, a handheld when someone holds one, a bag when someone holds or carries one.
 */
export function extrasOf(d: { all: Draft['all']; look: Draft['look'] }): ReadonlySet<string> {
  const out = new Set<string>();
  if (d.all('located-in').some((x) => ['desk', 'seat'].includes(d.look(x.say.place)))) out.add('seat');
  if (d.all('holds').some((x) => d.look(x.say.what) === 'handheld')) out.add('handheld');
  if (d.all('holds').some((x) => d.look(x.say.what) === 'bag') || d.all('located-in').some((x) => d.look(x.say.what) === 'bag')) out.add('bag');
  return out;
}

/**
 * Draws a set of statements: a reading's (open when nothing is drawable), or, on the observed side,
 * what happened when it fits none of the observed layouts (never drawn open: left empty, and reported).
 */
function drawSet(d: Draft, option: string, own: readonly RepElement[], openWhenEmpty: boolean): SceneElement[] {
  const b = d.b;
  const elements = d.elements;
  const r = { elements: own };
  const f = d.floor;
  // No presence: things alone are drawn ('' never matches an element); nothing at all: left open.
  const actor = actorOf(d) ?? '';
  if (!d.ss.length) {
    if (!openWhenEmpty) return [];
    const who = r.elements.find((e) => d.figure(e.id))?.id ?? option;
    return person(who, b.x + b.w / 2, f, 'standing', 1.05, [option], 'Left open: nothing more is known.', true);
  }
  const cite = (s: Statement | undefined) => (s ? [s.id] : [option]);
  const presence = (id: string) => d.figure(id);

  // Between two: one sends something to another, many receive it, one doesn't answer, or they are apart.
  const sends = d.one('sends', (x) => presence(x.from) && presence(x.to));
  // Apart from a thing only when nothing else places that thing (a phone put aside on their desk is drawn on the desk).
  const placed = (id: string) => !!d.one('located-in', (y) => y.what === id);
  const apart = d.one('apart', (x) => (presence(x.a) && presence(x.b)) || (presence(x.a) && !placed(x.b)) || (presence(x.b) && !placed(x.a)));
  const many = d.one('receives', (x) => presence(x.who) && d.count(x.who) > 1);
  // No answer between two people, neither of them the viewer: the viewer's own exchange is what happened, drawn on their screen.
  const isViewer = (id: string) => !!elements.get(id)?.own;
  const silent = d.one('exchange-absent', (x) => presence(x.from) && presence(x.to) && !isViewer(x.from) && !isViewer(x.to));
  const pair: [string | undefined, string] | undefined = sends
    ? [sends.say.from, sends.say.to]
    : apart
      ? presence(apart.say.a)
        ? [apart.say.a, apart.say.b]
        : [apart.say.b, apart.say.a]
      : silent
        ? [silent.say.to, silent.say.from]
        : many
          ? [undefined, many.say.who]
          : undefined;
  // A pair needs two ends: a relation of something with itself (a reply's slip) isn't drawn as one.
  if (pair && pair[0] !== pair[1]) {
    const [a, other] = pair;
    // A figure cites only what this layout draws of it: sending, receiving, no answer, being apart.
    const drawnHere = ['sends', 'apart', 'exchange-absent', 'receives'];
    const about = (id: string) => d.ss.filter((s) => drawnHere.includes(s.say.p) && Object.values(s.say).includes(id)).map((s) => s.id);
    const xa = b.x + 60;
    // Each party named above it, so two figures that look alike are told apart.
    if (a && d.count(a) > 1) {
      const n = Math.min(6, d.count(a));
      const before = d.out.length;
      group(d, a, b.x + 30, b.x + 30 + Math.max(90, (n - 1) * 32), f, d.count(a), about(a), 'One of them.');
      if (d.count(a) <= 6) d.add([nameAbove(a, d.out.slice(before), b.x + 30 + Math.max(90, (n - 1) * 32) / 2, f - 146, about(a))]);
    } else if (a) {
      const fig = person(a, xa, f, 'standing', 1, about(a), 'One of them.');
      d.add([...fig, nameAbove(a, fig, xa, f - 186, about(a))]);
    }
    // The other: one person, a group of them, or a thing, far off.
    const nb = d.count(other);
    const x1 = b.x + b.w - 50;
    if (!presence(other)) d.add(thing(d, other, x1 - 30, f, 90, about(other), 'The other, at a distance.'));
    else if (nb > 1) {
      const before = d.out.length;
      group(d, other, b.x + b.w - 170, x1, f, nb, about(other), 'One of them.');
      if (nb <= 6) d.add([nameAbove(other, d.out.slice(before), b.x + b.w - 110, f - 146, about(other))]);
    } else {
      const fig = person(other, x1 - 20, f, 'standing', 1, about(other), 'The other.');
      d.add([...fig, nameAbove(other, fig, x1 - 20, f - 186, about(other))]);
    }
    const mid = (xa + x1) / 2;
    // What was sent, between them: as many as it counts (up to three), unopened if it is waiting for them.
    if (sends) {
      const item = sends.say.item;
      const waits = d.one('waiting', (x) => x.what === item && x.for === other);
      const k = Math.min(3, d.count(item));
      for (let j = 0; j < k; j++) {
        if (d.look(item) === 'bubble') d.add(bubble(`${item}-${j}`, xa + 36 + j * 12, b.y + 16 + j * 50, 120, 2, 'right', waits ? STYLE.intended : STYLE.key, [sends.s.id, ...(waits ? [waits.s.id] : [])], waits ? 'Sent, and not yet opened.' : 'What was sent.'));
        else d.add(thing(d, j ? `${item}-${j}` : item, mid + j * 16, b.y + 120 + j * 8, 64, [sends.s.id], 'What was sent.', false, item));
      }
    }
    // What many received: in front of them, or (when it is what was sent) marked as with all of them.
    if (many && !(sends && sends.say.item === many.say.item)) d.add(thing(d, many.say.item, b.x + b.w - 110, b.y + 90, 90, [many.s.id], 'What they all received.'));
    else if (many) d.add([rect(`${many.say.who}-seen`, b.x + b.w - 170, f - 140, 120, 3, 1.5, STYLE.ink, [many.s.id], 'All of them have it.')]);
    // No answer from the other: an open bubble at their side.
    if (silent) d.add(bubble(`${silent.say.kind}-none`, x1 - 96, b.y + 16, 88, 2, 'left', STYLE.open, [silent.s.id], 'Where an answer would be: there isn’t one.'));
    return d.out;
  }

  // A group: as many places as it counts, the absent ones open, among the others rather than at an edge.
  const n = d.count(actor);
  if (n > 1) {
    const seat = d.one('located-in', (x) => x.what === actor && d.look(x.place) === 'seat');
    const gone = d.all('absent').flatMap((x) => {
      const part = d.one('part-of', (y) => y.part === x.say.what && y.whole === actor);
      return part ? [{ s: x.s, part: part.s, n: d.count(x.say.what) }] : [];
    });
    // The whole group absent: every place open.
    const away = d.one('absent', (x) => x.what === actor);
    if (away) gone.push({ s: away.s, part: away.s, n });
    const missing = Math.min(away ? n : n - 1, gone.reduce((s, g) => s + g.n, 0));
    // The absent take inner places, so they read as gaps among the others, not as the group's end.
    const middle = (n - 1) / 2;
    const inner = [...Array(n).keys()].slice(1, -1).sort((p, q) => Math.abs(p - middle) - Math.abs(q - middle));
    const openAt = new Set((missing <= n - 2 ? inner : [...Array(n).keys()]).slice(0, missing));
    // What waits for the group: above them, dashed.
    d.all('waiting')
      .filter((x) => x.say.for === actor && !d.figure(x.say.what))
      .slice(0, 1)
      .forEach(({ s, say }) => {
        for (let j = 0; j < Math.min(3, d.count(say.what)); j++) d.add(thing(d, j ? `${say.what}-${j}` : say.what, b.x + b.w / 2 - 60 + j * 60, b.y + 60, 56, [s.id], 'Waiting for them, not yet done.', true, say.what));
      });
    // Close together, centred: a group of two spread across the box would read as two people apart.
    const step = Math.min((b.w - 80) / (n - 1), 90);
    const x0 = b.x + b.w / 2 - (step * (n - 1)) / 2;
    const variants: (Variant | undefined)[] = [undefined, 'b', 'c'];
    // Many, none absent, no seats: up to six drawn, with the text's own words for how many.
    if (n > 6 && !seat && !missing) {
      const named = d.ss.find((s) => s.say.p !== 'part-of' && Object.values(s.say).includes(actor));
      group(d, actor, b.x + 60, b.x + b.w - 60, f, n, cite(named), 'One of them.');
      return d.out;
    }
    // Where the group is, when it is a place there is no picture for: a card naming it, above them.
    const where = d.one('located-in', (x) => x.what === actor && !KNOWN_LOOKS.includes(d.look(x.place)) && elements.has(x.place));
    if (where) d.add(standIn(where.say.place, b.x + b.w / 2 - 70, b.y + 6, 140, 34, [where.s.id], 'Where they are: a card naming the place.'));
    for (let k = 0, v = 0; k < n; k++) {
      const x = x0 + k * step;
      const open = openAt.has(k);
      const cites = open ? [gone[0].s.id, gone[0].part.id] : cite(seat?.s ?? where?.s);
      if (seat) d.add(chair(`${actor}-seat-${k}`, x, f, 50, open ? cites : cite(seat.s), open ? 'An empty place.' : 'A place.', open));
      d.add(person(`${actor}-${k}`, x, seat ? f - 2 : f, seat ? 'seated' : 'standing', n > 4 ? 0.8 : 0.9, cites, open ? 'One of them, not there: their place open.' : 'One of them.', open, open ? undefined : variants[v++ % 3]));
    }
    // Something one of them brought, in front of the group.
    for (const { s, say } of d.all('holds').filter((x) => x.say.who === actor || !!d.one('part-of', (y) => y.part === x.say.who && y.whole === actor))) {
      const one = d.one('part-of', (y) => y.part === say.who && y.whole === actor);
      d.add(thing(d, say.what, b.x + b.w / 2, f, 60, [s.id, ...(one ? [one.s.id] : [])], 'What one of them brought.'));
    }
    return d.out;
  }

  const pose = poseOf(d, actor);
  let ax = b.x + 84;

  // Seated: at a desk (and what is on it), or on a seat.
  const at = d.one('located-in', (x) => x.what === actor && ['desk', 'seat'].includes(d.look(x.place)));
  const exceeds = d.all('exceeds');
  if (pose === 'seated' && at) {
    ax = b.x + 74;
    d.add(chair(`${actor}-seat`, ax, f, 52, cite(at.s), 'Where they sit.'));
    if (d.look(at.say.place) === 'desk') {
      const w = exceeds.length ? 160 : 240;
      const dx = ax + 34;
      d.add(desk(at.say.place, dx, f, w, 84, cite(at.s), 'Where they are.'));
      const on = d.all('located-in').filter((x) => x.say.place === at.say.place && x.say.what !== actor);
      for (const { s, say } of on) {
        const look = d.look(say.what);
        if (look === 'laptop') d.add(laptop(say.what, dx + (exceeds.length ? 24 : 60), f - 84, exceeds.length ? 108 : 112, [s.id], 'In front of them.'));
        else if (look === 'handheld') {
          const aside = d.one('apart', (x) => (x.a === actor && x.b === say.what) || (x.b === actor && x.a === say.what));
          const waits = d.one('waiting', (x) => x.for === actor && !!d.one('located-in', (y) => y.what === x.what && y.place === say.what));
          const on = waits && d.one('located-in', (y) => y.what === waits.say.what && y.place === say.what);
          d.add(deviceDown(say.what, dx + w - 48, f - 92, 36, [s.id, ...[aside, waits, on].filter((x) => !!x).map((x) => x!.s.id)], 'Put aside, face down: something waiting on it, unseen.', !!waits));
        } else if (look === 'box') {
          const waits = d.one('waiting', (x) => x.what === say.what);
          d.add(parcel(say.what, dx + w / 2 + 30, f - 84, 56, [s.id, ...(waits ? [waits.s.id] : [])], 'On their desk, not yet gone.'));
        }
      }
    }
  }

  // Reaching to something on a wall, with things joining it: the board, what was on it, what is added.
  const joins = d.one('joins', (x) => x.at === actor);
  if (joins) {
    const into = joins.say.into;
    const x0 = b.x + 150;
    d.add([rect(into, x0, b.y + 6, 170, f - b.y - 10, 10, STYLE.plane, [joins.s.id], 'What things are added to.')]);
    const before = d.all('part-of').filter((x) => x.say.whole === into);
    let row = 0;
    for (const { s, say } of before) for (let k = 0; k < d.count(say.part); k++) d.add(card(`${say.part}-${k}`, x0 + 16, b.y + 20 + row++ * 40, 138, 32, STYLE.surface, [s.id], 'What was there.'));
    for (let k = 0; k < d.count(joins.say.what); k++) d.add(card(`${joins.say.what}-${k}`, x0 + 16, b.y + 20 + row++ * 40, 138, 32, STYLE.key, [joins.s.id], 'What was added.'));
    ax = x0 + 6 - reachOffset('pointing', 1.05)[0];
  }

  // Something due, and what was waited for arriving after it.
  const after = d.one('precedes', (x) => d.look(x.a) === 'deadline');
  if (after) {
    d.add([line(`${after.say.a}-way`, [b.x, f - 1], [b.x + b.w, f - 1], STYLE.fine, [after.s.id], 'The way it comes.')]);
    d.add([line(after.say.a, [b.x + 210, f - 150], [b.x + 210, f], STYLE.intended, [after.s.id], 'When it was due.')]);
    if (d.look(after.say.b) === 'box') d.add(parcel(after.say.b, b.x + 320, f - 2, 52, [after.s.id], 'Arriving after it was due.'));
    ax = b.x + 120;
  }

  // Moving: a way underfoot, further along.
  const moves = d.one('passes', (x) => x.mover === actor);
  if (moves) {
    d.add([line(`${actor}-way`, [b.x, f - 1], [b.x + b.w, f - 1], STYLE.hair, [moves.s.id], 'Moving along.')]);
    ax = b.x + 250;
  }

  // A look the stage doesn't know: a plain stand-in, and what is at it at its foot.
  for (const { s, say } of d.all('located-in')) {
    const look = d.look(say.place);
    if (KNOWN_LOOKS.includes(look) || !elements.has(say.place) || say.what === actor) continue;
    if (!d.out.some((e) => e.id === say.place)) {
      d.add(standIn(say.place, b.x + 250, f - 150, 72, 148, [s.id], 'A place there is no picture for: a card that names it.'));
      d.claim('floor-right', 'top-right');
    }
    // A box stands at its foot; anything else is shown on it.
    if (!d.figure(say.what)) d.add(thing(d, say.what, b.x + 286, d.look(say.what) === 'box' ? f : f - 60, 44, [s.id], 'Left there, or on it.'));
  }
  const by = d.one('located-in', (x) => x.what === actor && !KNOWN_LOOKS.includes(d.look(x.place)) && elements.has(x.place));
  if (by) ax = b.x + 200;

  // The presence itself, in its pose.
  const waitsFor = d.one('waiting', (x) => x.what === actor);
  const believes = d.one('believes', (x) => x.who === actor);
  const poseCite = [joins?.s, at?.s, moves?.s, d.one('holds', (x) => x.who === actor)?.s, by?.s, waitsFor?.s, believes?.s].filter((s): s is Statement => !!s).map((s) => s.id);
  const gone = d.one('absent', (x) => x.what === actor);
  const about = d.ss.find((s) => Object.values(s.say).includes(actor));
  if (actor) {
    // Citing only what its pose draws: a figure no rule places is context, and its statements stay listed as not drawn.
    void about;
    d.add(person(actor, ax, pose === 'seated' ? f - 2 : f, pose, pose === 'seated' ? 1 : 1.05, poseCite.length ? poseCite : cite(gone?.s), 'Them.', !!gone));
    d.claim(ax < b.x + b.w * 0.36 ? 'floor-left' : ax < b.x + b.w * 0.64 ? 'floor-mid' : 'floor-right');
  }
  if (at && d.look(at.say.place) === 'desk') d.claim('floor-mid', 'floor-right');
  if (joins) d.claim('floor-mid', 'floor-right', 'top-mid', 'top-right');
  if (after) d.claim('floor-mid', 'floor-right');

  // What someone holds to be so (believes): a plain bubble by them. What it says is its own statement.
  if (believes && d.take('top-mid', 'top-left', 'top-right')) d.add(bubble(`${actor}-says`, ax + 30, b.y + 30, 120, 2, 'left', STYLE.surface, [believes.s.id], 'What they hold to be so: theirs, not established.'));

  // Things that wait for them unopened (what was sent to them): beside them, dashed.
  for (const { s, say } of d.all('waiting').filter((x) => x.say.for === actor && d.look(x.say.what) === 'bubble')) {
    d.claim('top-mid', 'top-right');
    for (let j = 0; j < Math.min(3, d.count(say.what)); j++) d.add(bubble(`${say.what}-${j}`, ax + 50 + j * 14, b.y + 18 + j * 50, 112, 2, 'left', STYLE.intended, [s.id], 'Waiting for them, unopened.'));
  }

  // One thing, then another (not a deadline): each, in order along a line.
  for (const { s, say } of d.all('precedes').filter((x) => d.look(x.say.a) !== 'deadline').slice(0, 1)) {
    d.claim('top-left', 'top-mid', 'top-right');
    const y = b.y + 50;
    // Each as wide as its name; the line runs between their edges, left to right in the order they came.
    const [wa, wb] = [say.a, say.b].map((id) => Math.max(100, Math.min(150, NAME_WIDTH(id))));
    const [xa, xb] = [b.x + 16 + wa / 2, b.x + b.w - 16 - wb / 2];
    d.add(thing(d, say.a, xa, y + 30, 100, [s.id], 'What came first.'));
    if (xb - wb / 2 - (xa + wa / 2) > 24) d.add([line(`${say.a}-then`, [xa + wa / 2 + 8, y + 15], [xb - wb / 2 - 8, y + 15], STYLE.fine, [s.id], 'Then.')]);
    d.add(thing(d, say.b, xb, y + 30, 100, [s.id], 'What came after.'));
  }

  // In a pocket, while moving.
  const pocket = d.one('located-in', (x) => x.place === actor && d.look(x.what) === 'handheld');
  if (pocket) d.add([rect(pocket.say.what, ax - 10, f - 86, 10, 16, 3, STYLE.ink, [pocket.s.id], 'Put away, with them.')]);

  // A notice waiting for them: it came up, unopened.
  for (const { s, say } of d.all('waiting').filter((x) => x.say.for === actor && d.look(x.say.what) === 'notice')) {
    d.claim('top-left');
    d.add(card(say.what, b.x + 30, b.y + 40, 150, 40, STYLE.open, [s.id], 'It came up, and went, unopened.'));
    d.add([circle(`${say.what}-mark`, b.x + 176, b.y + 42, 5, STYLE.mark, [s.id], 'Unopened.')]);
  }

  // Anything else waiting for them (not a notice, a pile or what was sent): near them, dashed.
  const drawnAlready = (id: string) => d.out.some((e) => e.id === id || e.id.startsWith(`${id}-`));
  for (const { s, say } of d.all('waiting').filter((x) => x.say.for === actor && !['notice', 'card', 'bubble'].includes(d.look(x.say.what)) && !d.figure(x.say.what) && !drawnAlready(x.say.what))) {
    const z = d.take('floor-mid', 'floor-right', 'top-mid');
    if (z) d.add(thing(d, say.what, z.x, z.floor, 70, [s.id], 'Waiting for them, not yet done.', true));
  }

  // A pile waiting for them.
  for (const { s, say } of d.all('waiting').filter((x) => x.say.for === actor && d.look(x.say.what) === 'card')) {
    d.claim('top-right');
    const spots: [number, number][] = [[300, 20], [292, 62], [306, 104]];
    for (let k = 0; k < Math.min(3, d.count(say.what)); k++) d.add(card(`${say.what}-${k}`, b.x + spots[k][0], b.y + spots[k][1], 86, 34, STYLE.surface, [s.id], 'One thing after another, waiting for them.'));
  }

  // Something taking longer than planned: each bar planned this long (dashed), taking longer (solid).
  if (exceeds.length) d.claim('top-mid', 'top-right');
  for (const { s, say } of exceeds) for (let k = 0; k < Math.min(3, d.count(say.a)); k++) d.add(progress(`${say.a}-${k}`, b.x + 196, b.y + 24 + k * 30, 110, 170 - k * 18, [s.id], 'Planned this long, taking longer.'));

  // A handheld screen with something on it: held up in front of them, or set beside them.
  const shown = d.all('located-in').filter((x) => d.look(x.say.place) === 'handheld' && d.look(x.say.what) === 'bubble');
  const screen = shown[0]?.say.place;
  if (screen && !d.one('located-in', (x) => x.what === screen && d.look(x.place) === 'desk')) {
    d.claim('floor-mid', 'top-mid', 'floor-right', 'top-right');
    const held = !!d.one('holds', (x) => x.who === actor && x.what === screen);
    const dev = held ? device(screen, b.x + 150, b.y + 40, 96, 170, [shown[0].s.id], 'What they hold up, and what is on it.') : device(screen, b.x + 176, b.y + 8, 116, 216, [shown[0].s.id], 'Beside them, and what is on it.');
    d.add(dev.els);
    const sc = dev.screen;
    let y = sc.y + (held ? 14 : 10);
    for (const { s, say } of shown) {
      const draft = d.one('waiting', (x) => x.what === say.what);
      if (draft) {
        d.add(bubble(say.what, sc.x + 18, y + 38, sc.w - 26, 6, 'right', STYLE.intended, [s.id, draft.s.id], 'Written, kept for later: not sent.'));
        const c = draft.say.for;
        if (d.look(c) === 'clock') {
          const [cx, cy] = [b.x + 330, b.y + 52];
          d.add([circle(c, cx, cy, 16, STYLE.fine, [draft.s.id], 'Later.'), line(`${c}-hand-1`, [cx, cy], [cx, cy - 10], STYLE.fine, [draft.s.id], 'Later.'), line(`${c}-hand-2`, [cx, cy], [cx + 8, cy + 4], STYLE.fine, [draft.s.id], 'Later.')]);
        }
      } else {
        const seen = d.one('receives', (x) => x.who === actor && x.item === say.what);
        d.add(bubble(say.what, sc.x + 6, y, sc.w - (held ? 22 : 30), held ? 3 : 2, 'left', STYLE.key, [s.id, ...(seen ? [seen.s.id] : [])], 'What reached them, open.'));
        y += 52;
      }
    }
    const none = d.one('exchange-absent', (x) => x.from === actor);
    if (none) d.add([rect(`${none.say.kind}-field`, sc.x + 6, sc.y + sc.h - 26, sc.w - 12, 16, 8, STYLE.open, [none.s.id], 'Where their answer would go: left empty.')]);
  }

  // Something that reached them, a part of it standing out.
  for (const { s, say } of d.all('receives').filter((x) => x.say.who === actor && d.look(x.say.item) === 'bubble' && !shown.some((y) => y.say.what === x.say.item))) {
    d.claim('top-mid', 'top-right');
    d.add(bubble(say.item, b.x + 150, b.y + 30, 220, 4, 'left', STYLE.key, [s.id], 'What reached them.'));
    const part = d.one('part-of', (x) => x.whole === say.item);
    if (part) d.add([rect(part.say.part, b.x + 160, b.y + 59, 190, 3, 1.5, STYLE.ink, [part.s.id], 'The part that stood out.')]);
  }

  // Holding something that isn't a screen: it, at their hand.
  for (const { s, say } of d.all('holds').filter((x) => x.say.who === actor && d.look(x.say.what) !== 'handheld' && !d.out.some((e) => e.id === x.say.what))) {
    d.claim(ax < b.x + b.w * 0.5 ? 'floor-mid' : 'floor-right');
    d.add(thing(d, say.what, ax + 44, f - 66, 48, [s.id], 'What they hold.'));
  }

  // Something not there: its outline, open, in a free place.
  for (const { s, say } of d.all('absent').filter((x) => !d.figure(x.say.what))) {
    const z = d.take(...((moves ? ['floor-left', 'floor-mid'] : ['floor-right', 'floor-mid', 'floor-left']) as Zone[]));
    if (z) d.add(thing(d, say.what, z.x, z.floor, 56, [s.id], 'Not there: only its outline.', true));
  }

  // A thing and how it is (a feature in the text's word): the thing, and that word under it. Only for a
  // thing not drawn already, so a feature never lands on the wrong thing.
  const drawnIds = new Set(d.out.map((e) => e.id));
  for (const { s, say } of d.all('form').filter((x) => !drawnIds.has(x.say.what) && !d.figure(x.say.what))) {
    const z = d.take('floor-right', 'floor-mid', 'floor-left', 'top-right', 'top-left');
    if (!z) continue;
    // Named, unless there is a picture of it: a plain card for 'a timetable that changed' would say nothing.
    const it = ['box', 'laptop', 'handheld'].includes(d.look(say.what)) ? thing(d, say.what, z.x, z.floor - 26, 80, [s.id], 'The thing it is about.') : standIn(say.what, z.x - 40, z.floor - 56, 80, 30, [s.id], 'The thing it is about, named.');
    d.add(it);
    // The word above the thing, naming the shapes drawn for it.
    d.add([kit.label(`${say.what}-feature`, featureKey(say.feature), [z.x, z.floor - 70], 'middle', [s.id], 'How it is, in the text’s word.', { width: 100, tone: 'label-soft', names: it.filter((e) => e.kind !== 'label').map((e) => e.id) })]);
  }

  // One thing as what would bring about another (causes, 2026-12-02): the cause on the left, what it
  // would explain on the right, a line with a head from one to the other. An explanation is rarely a
  // thing with a picture (bad weather, a technical error), so each end is named, or a person when it is
  // one. An end that is a statement is drawn as what that statement is about, never as the statement:
  // the frame says "this, because of that", the statement itself stays with what happened. An end
  // already drawn isn't drawn again; then there is no line, since where it stands isn't known here.
  for (const { s, say } of d.all('causes').slice(0, 1)) {
    const end = (ref: string): string | undefined => {
      if (elements.has(ref)) return ref;
      const st = [...d.ss, ...d.context].find((x) => x.id === ref);
      if (!st) return undefined;
      return Object.entries(st.say).find(([k, v]) => k !== 'p' && typeof v === 'string' && elements.has(v))?.[1] as string | undefined;
    };
    const [from, to] = [end(say.cause), end(say.effect)];
    if (!from || !to || from === to) continue;
    const has = (id: string) => d.out.some((e) => e.id === id || e.id.startsWith(`${id}-`));
    const place = (id: string, prefs: Zone[], why: string): { x: number; y: number; w: number } | undefined => {
      if (has(id)) return undefined;
      const z = d.take(...prefs);
      if (!z) return undefined;
      if (d.figure(id)) {
        d.add(person(id, z.x, z.floor, 'standing', 0.8, [s.id], why));
        d.add([nameAbove(id, d.out.filter((e) => e.id === id || e.id.startsWith(`${id}-`)), z.x, z.floor - 146, [s.id])]);
        return { x: z.x, y: z.floor - 70, w: 50 };
      }
      const w = Math.max(100, Math.min(150, NAME_WIDTH(id)));
      const y = z.floor === d.floor ? b.y + b.h / 2 - 17 : z.floor - 40;
      d.add(standIn(id, z.x - w / 2, y, w, 34, [s.id], why));
      return { x: z.x, y: y + 17, w };
    };
    const a = place(from, ['floor-left', 'top-left'], 'What might have brought it about: suggested, not known.');
    const c = place(to, ['floor-right', 'top-right'], 'What it would explain.');
    if (!a || !c) continue;
    const [x0, x1, y] = [a.x + a.w / 2 + 10, c.x - c.w / 2 - 10, (a.y + c.y) / 2];
    if (x1 - x0 < 30) continue;
    d.claim('floor-mid');
    d.add([
      line(`${from}-brings`, [x0, y], [x1, y], STYLE.fine, [s.id], 'Would bring about.'),
      line(`${from}-brings-head-1`, [x1 - 9, y - 6], [x1, y], STYLE.fine, [s.id], 'Towards what it would explain.'),
      line(`${from}-brings-head-2`, [x1 - 9, y + 6], [x1, y], STYLE.fine, [s.id], 'Towards what it would explain.'),
    ]);
  }
  return d.out;
}

// ---------- What happened ----------

/** Draws what happened inside `b`: the reported and implied statements, and nothing else. */
export function depictObserved(m: Meaning, b: Box): SceneElement[] {
  const elements = new Map(m.rep.elements.map((e) => [e.id, e]));
  const d = new Draft(b, m.rep.statements.filter((s) => drawable(s) && s.commitment !== 'possible'), elements, m.looks);
  const own = m.rep.elements.find((e) => e.own)?.id;
  const cx = b.x + b.w / 2;
  const passing = m.rep.time.phases.length > 1;

  // An exchange with the viewer, seen on their own handheld screen: what they sent, what hasn't come.
  const sent = d.one('sends', (x) => x.from === own && d.look(x.item) === 'bubble');
  const none = d.one('exchange-absent', (x) => x.to === own);
  if (sent || none) {
    const dev = device(`${own}-screen`, cx - 96, b.y + 38, 192, 316, [(sent ?? none)!.s.id], 'Their own screen: where it happened.');
    const s = dev.screen;
    if (passing) d.add(dayPassing('time', cx - 128, cx + 128, b.y + 26, [(none ?? sent)!.s.id], 'Time has gone by since.'));
    d.add(dev.els);
    const to = sent?.say.to ?? none?.say.from;
    if (to) d.add([circle(`${to}-at`, s.x + 18, s.y + 18, 10, STYLE.person, [(sent ?? none)!.s.id], 'Who it is with.'), rect(`${to}-name`, s.x + 34, s.y + 14, 58, 8, 4, STYLE.plane, [(sent ?? none)!.s.id], 'Their name.')]);
    d.add([line('start', [s.x + 6, s.y + 36], [s.x + s.w - 6, s.y + 36], STYLE.hair, [(sent ?? none)!.s.id], 'Where it begins.')]);
    if (sent) d.add([...bubble(sent.say.item, s.x + 34, s.y + 52, s.w - 46, 3, 'right', STYLE.key, [sent.s.id], 'What they sent.'), rect(`${sent.say.item}-sent`, s.x + s.w - 24, s.y + 112, 12, 3, 1.5, STYLE.ink, [sent.s.id], 'Sent.')]);
    // Where an answer would be: open, and still awaited if the viewer is waiting for it.
    const awaited = none && d.one('waiting', (x) => x.what === own && x.for === none.say.kind);
    if (none) d.add(bubble(none.say.kind, s.x + 10, s.y + 134, 76, 2, 'left', STYLE.open, [none.s.id, ...(awaited ? [awaited.s.id] : [])], 'Where an answer would be: there isn’t one, still awaited.'));
    d.add([rect('next', s.x + 8, s.y + s.h - 30, s.w - 16, 20, 10, STYLE.plane, [(sent ?? none)!.s.id], 'Where they would write next.')]);
    return d.out;
  }

  // Something on the calendar moved later: where it was (open), and where it is now.
  const moved = d.one('shifts', (x) => x.later && d.look(x.what) === 'milestone');
  if (moved) {
    const cal = calendar('time', b.x + 20, b.y + 40, b.w - 40, 250, 3, 5, [moved.s.id], 'Three weeks.');
    const [wx, wy] = cal.cell(1, 4);
    const [nx, ny] = cal.cell(2, 4);
    d.add([...cal.els, ...flag(`${moved.say.what}-was`, wx - 8, wy + 22, 44, [moved.s.id], 'Where it was.', true), ...flag(moved.say.what, nx - 8, ny + 22, 44, [moved.s.id], 'Where it is now: later.')]);
    return d.out;
  }

  // Something awaited that isn't there: its outline, open, and the time gone by over it.
  const missing = d.one('absent', (x) => d.look(x.what) === 'box');
  if (missing) {
    const f = b.y + b.h - 40;
    if (passing) d.add(dayPassing('time', cx - 128, cx + 128, b.y + 60, [missing.s.id], 'Time has gone by.'));
    d.add([line('ground', [b.x + 40, f], [b.x + b.w - 40, f], STYLE.fine, [missing.s.id], 'Where it would be.')]);
    d.add(parcel(missing.say.what, cx, f, 120, [missing.s.id], 'Not there: only its outline.', true));
    const wait = d.one('waiting', (x) => x.for === missing.say.what);
    if (wait) d.add(person(wait.say.what, cx - 140, f, 'standing', 1.05, [wait.s.id], 'Waiting for it.'));
    return d.out;
  }
  // Anything else: what happened, drawn by the same rules as a reading, from its established statements alone.
  const area = { x: b.x + 20, y: b.y + 60, w: b.w - 40, h: b.h - 80 };
  const rest = new Draft(area, d.ss, elements, m.looks);
  const out = withWords(m.words, () => withSupported(extrasOf(rest), () => drawSet(rest, 'observed', [], false)));
  return out.length || (!d.ss.length && !m.gaps) ? out : cannotDraw('observed', area);
}

/** The drawable statements no element cites: what the scene leaves undrawn (empty when everything is drawn). */
export function undrawn(statements: readonly Statement[], els: readonly SceneElement[]): string[] {
  const cited = new Set(els.flatMap((e) => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : [])));
  return statements.filter((s) => drawable(s) && !cited.has(s.id)).map((s) => s.id);
}
