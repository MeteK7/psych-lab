import { Composed, ESTABLISHED, SceneElement, Statement, StyleRef, composeScene, holdsIn, kit } from '../../../shared/visual';
import type { RepElement } from '../../../shared/visual';
import { arrange } from '../../../scenes/arrange';
import { InPlacePhase, InPlaceView, composeInPlace, depictAround, depictEvent } from '../../../scenes/in-place';
import { Meaning, drawable } from '../../../scenes/meaning';
import { Box, STYLE, circle, drawnOnly, line } from '../../../scenes/objects';
import { Told, namedIn } from '../../../scenes/own-scene';
import { PICTURES, PictureSource, withPictures } from '../../../scenes/pictures';
import { picture } from '../reuse/reuse';
import { ICON_SOURCE } from '../reuse/icons/icons';
import { Asset, How, StatePicture, pictureAs } from './asset';

/**
 * Hybrid assets (2026-12-11, Lab only): a situation's scene, with its things as they are said to be, and what
 * happened at more than one time drawn at each. The scene is CS3's composer's, unchanged: each thing is given
 * a picture of how it is before the composer asks for one, and the event is drawn again where it holds
 * more than one moment. Nothing here knows a situation or a thing.
 */
export interface Situation {
  id: string;
  name: string;
  meaning: Meaning;
  /** What its words for how a thing is mean, as a thing can be drawn: by the word. */
  how: Readonly<Record<string, How>>;
  /** For the words-hidden test: each statement about how something is, or when, in words; and what would be said instead were it not so. */
  test: Readonly<Record<string, { says: string; instead: readonly Statement[]; phases?: readonly string[] }>>;
}

/** Today's engine; with ways of being, on icons alone; with things also described. */
export type Mode = 'today' | 'icons' | 'described';
export interface View {
  phase: InPlacePhase;
  look: string | null;
  mode: Mode;
  /** Moments side by side, or one at a time: which, in order, with the time between them in between (0, 0.5, 1 …). */
  moment?: number;
  wordless?: boolean;
}

const pictures: PictureSource = (look) => PICTURES[look] ?? ICON_SOURCE(look);
const MARK = ' as ';
type Say = Record<string, string>;
/** How much wider what happened is drawn, when it holds more than one moment. */
const ROOMIER = 190;
const lookIn = (looks: Readonly<Record<string, string>>, e: RepElement) => looks[e.id] ?? (e.kind === 'presence' ? 'figure' : 'thing');

/** Statements as the composer takes them, and each thing's picture as it is said to be. */
interface Told2 {
  statements: Statement[];
  looks: Record<string, string>;
  words: Record<string, string>;
  /** Which shapes have a style of their own, by the thing. */
  styled: Record<string, readonly (StyleRef | undefined)[]>;
  /** How each thing is said to be. */
  hows: ReadonlyMap<string, How>;
  /** Things in what happened that are drawn again here, as they are said to be here. */
  again: RepElement[];
}

function telling(s: Situation, ss: readonly Statement[], elements: readonly RepElement[], looks: Readonly<Record<string, string>>, assets: Readonly<Record<string, Asset>>, drawn: Map<string, StatePicture>, unsure: ReadonlySet<string> = new Set(), before?: { hows: ReadonlyMap<string, How>; elements: readonly RepElement[] }): Told2 {
  const hows = new Map<string, How>(before?.hows);
  const out: Told2 = { statements: [], looks: {}, words: {}, styled: {}, hows, again: [] };
  const add = (id: string, how: How) => hows.set(id, { ...hows.get(id), ...how, ...(how.parts ? { parts: { ...hows.get(id)?.parts, ...how.parts } } : {}) });
  const byId = new Map(elements.map((e) => [e.id, e]));
  const look = (id: string) => (byId.has(id) ? lookIn(looks, byId.get(id)!) : '');
  // A part its whole knows of is drawn in its place, on the whole.
  const within = new Map<string, { whole: string; part: string }>();
  for (const x of ss) {
    const say = x.say as unknown as Say;
    const asset = x.say.p === 'part-of' ? assets[look(say['whole'])] : undefined;
    if (asset && (asset.parts?.[look(say['part'])] || asset.groups?.[look(say['part'])])) within.set(say['part'], { whole: say['whole'], part: look(say['part']) });
  }
  for (const x of ss) {
    const say = x.say as unknown as Say;
    if (x.say.p === 'part-of' && within.has(say['part'])) continue;
    const how = x.say.p === 'form' && Object.hasOwn(s.how, say['feature']) ? s.how[say['feature']] : undefined;
    if (x.say.p !== 'form' || !how) {
      out.statements.push(x);
      continue;
    }
    const inside = within.get(say['what']);
    const on = inside?.whole ?? say['what'];
    const { place, ...rest } = how;
    add(on, inside ? { ...rest, ...(place ? { parts: { [inside.part]: place } } : {}) } : how);
    // Its word is kept, under a name no other rule draws it by.
    const word = `${inside ? `${inside.part} ` : ''}${say['feature']}${MARK}`;
    const said = s.meaning.words[`ft.${say['feature']}`];
    if (said) out.words[`ft.${word}`] = inside ? `${s.meaning.words[`el.${say['what']}`] ?? ''} ${said}`.trim() : said;
    out.statements.push({ ...x, say: { p: 'form', what: on, feature: word } });
  }
  // Something in what happened that is said here to be some way is drawn here again, so: under a name of its
  // own, as the composer draws around what has happened and never changes it.
  for (const e of before?.elements ?? []) {
    if (!out.statements.some((x) => x.say.p === 'form' && x.say.what === e.id && x.say.feature.endsWith(MARK))) continue;
    const id = `${e.id}.again`;
    out.again.push({ ...e, id });
    byId.set(id, { ...e, id });
    out.looks[id] = look(e.id);
    hows.set(id, hows.get(e.id)!);
    const name = s.meaning.words[`el.${e.id}`];
    if (name) out.words[`el.${id}`] = name;
    out.statements = out.statements.map((x) => ({ ...x, say: Object.fromEntries(Object.entries(x.say).map(([k, v]) => [k, k !== 'p' && v === e.id ? id : v])) as unknown as Statement['say'] }));
  }
  for (const id of unsure) hows.set(id, { unsure: true });
  for (const [id, how] of hows) {
    if (!byId.has(id)) continue;
    const seen = out.looks[id] ?? look(id);
    const p = seen === 'figure' ? undefined : pictureAs(seen, how, pictures, assets);
    if (!p) continue;
    const name = `${seen}${MARK}${JSON.stringify(how)}`;
    drawn.set(name, p);
    out.looks[id] = name;
    out.styled[id] = p.shapes.map((x) => x.style);
  }
  return out;
}

/** Each shape in its picture's own style, where it has one: the composer draws a picture in one style. */
function styledAs(els: readonly SceneElement[], prefix: string, styled: Told2['styled']): SceneElement[] {
  return els.map((e) => {
    const m = e.kind === 'shape' && e.id.startsWith(prefix) ? /^(.+)-(\d+)$/.exec(e.id.slice(prefix.length)) : null;
    // Several of one thing are numbered: the number is not its shape's.
    const style = m && (styled[m[1]] ?? styled[m[1].replace(/-\d+$/, '')])?.[Number(m[2])];
    return style ? ({ ...e, style } as SceneElement) : e;
  });
}

const named = (els: readonly SceneElement[], prefix: string): SceneElement[] => els.map((e) => ({ ...e, id: prefix + e.id, ...(e.kind === 'label' && e.names ? { names: e.names.map((n) => prefix + n) } : {}) }) as SceneElement);

/** What happened, at each of its moments. Null when it holds one, or isn't of things alone. */
function eventMoments(s: Situation, at: number | undefined, assets: Readonly<Record<string, Asset>>, drawn: Map<string, StatePicture>, wide: boolean): { els: SceneElement[]; event: Box; words: Record<string, string> } | null {
  const m = s.meaning;
  const phases = m.rep.time.phases;
  const ss = m.rep.statements.filter((x) => ESTABLISHED.includes(x.commitment) && drawable(x));
  const there = new Map(m.rep.elements.map((e) => [e.id, e]));
  const people = ss.some((x) => namedIn(x, there).some((id) => there.get(id)?.kind === 'presence'));
  if (phases.length < 2 || people || !ss.some((x) => x.phases?.length) || ss.some((x) => x.say.p === 'shifts' || x.say.p === 'sends')) return null;
  const { event: narrow, els: before } = depictEvent(m);
  const event = wide ? { ...narrow, x: narrow.x - ROOMIER, w: narrow.w + ROOMIER } : narrow;
  const words: Record<string, string> = {};
  const asked = ss.find((x) => m.rep.statements.some((q) => q.say.p === 'question' && q.say.about === x.id));
  const focus = asked && namedIn(asked, there)[0];
  const holds = (x: Statement, k: number) => holdsIn(m.rep, x, k);

  const scene = (k: number, between: boolean, box: Box, prefix: string): SceneElement[] => {
    let here = ss.filter((x) => holds(x, k) || (between && holds(x, k + 1)));
    // What isn't there any more is drawn where it was, as its outline.
    const gone = new Set(here.flatMap((x) => (x.say.p === 'absent' ? [x.say.what] : [])));
    const was = ss.filter((x) => x.say.p === 'located-in' && gone.has(x.say.what) && !here.includes(x));
    here = [...was, ...here];
    const unsure = new Set(between ? ss.filter((x) => x.phases?.length).flatMap((x) => namedIn(x, there).slice(0, 1)) : []);
    // How a thing was in between isn't known, so no word for how it is draws it.
    if (between) here = here.filter((x) => !(x.phases?.length && x.say.p === 'form' && here.some((y) => y.say.p !== 'form' && namedIn(y, there).includes((x.say as { what: string }).what))));
    const told = telling(s, here, m.rep.elements, m.looks, assets, drawn, unsure);
    for (const id of gone) {
      const p = pictureAs(lookIn(m.looks, there.get(id)!), { gone: true }, pictures, assets);
      if (!p) continue;
      drawn.set(`${id}${MARK}gone`, p);
      told.looks[id] = `${id}${MARK}gone`;
      told.styled[id] = p.shapes.map((x) => x.style);
      told.statements.push(...here.filter((x) => x.say.p === 'absent' && x.say.what === id).map((x): Statement => ({ ...x, say: { p: 'form', what: id, feature: `gone${MARK}` } })));
    }
    Object.assign(words, told.words);
    const count = (id: string) => (typeof there.get(id)?.count === 'number' ? Math.min(there.get(id)!.count as number, 4) : there.get(id)?.count ? 3 : 1);
    const t: Told = { ss: told.statements, elements: there, look: (id) => told.looks[id] ?? lookIn(m.looks, there.get(id)!), count, words: { ...m.words, ...words }, focus, id: 'base:observed' };
    const els = withPictures(source(drawn), () => arrange(t, box).els).filter((e) => !(between && e.kind === 'label'));
    return named(styledAs(els, '', told.styled), prefix);
  };

  const n = phases.length;
  const way = event.y + event.h - 42;
  const top = event.y + 40;
  const h = way - 22 - top;
  const cites = ss.filter((x) => x.phases?.length || x.say.p === 'precedes').map((x) => x.id);
  const mark = (k: number, x: number, now: boolean): SceneElement[] => [circle(`time-${k}`, x, way, now ? 6 : 4, now ? STYLE.mark : STYLE.ink, cites, 'One time it was so.')];
  const name = (k: number, x: number): SceneElement[] => (m.words[`at.${phases[k]}`] ? [kit.label(`time-${k}-name`, `at.${phases[k]}`, [x, way + 27], 'middle', cites, 'When.', { width: (event.w - 20) / n - 6, tone: 'label', names: [`time-${k}`] })] : []);
  const rail = (x0: number, x1: number) => [
    line('time-way', [x0, way], [x1, way], STYLE.fine, cites, 'Time, passing to the right.'),
    line('time-way-1', [x1 - 8, way - 5], [x1, way], STYLE.fine, cites, 'Time, passing to the right.'),
    line('time-way-2', [x1 - 8, way + 5], [x1, way], STYLE.fine, cites, 'Time, passing to the right.'),
  ];
  const out: SceneElement[] = [];
  const cell = (event.w - 20) / n;
  const mid = (k: number) => event.x + 10 + cell * (k + 0.5);
  if (at === undefined) {
    phases.forEach((_, k) => out.push(...scene(k, false, { x: mid(k) - cell / 2 + 6, y: top, w: cell - 12, h }, `m${k}.`)));
    out.push(...rail(mid(0), event.x + event.w - 14), ...phases.flatMap((_, k) => [...mark(k, mid(k), false), ...name(k, mid(k))]));
  } else {
    const k = Math.min(n - 1, Math.floor(at));
    const between = at > k;
    out.push(...scene(k, between, { x: event.x + 30, y: top, w: event.w - 60, h }, ''));
    out.push(...rail(mid(0), event.x + event.w - 14), ...phases.flatMap((_, i) => [...mark(i, mid(i), false), ...name(i, mid(i))]));
    out.push({ ...circle('time-now', mid(0) + (mid(n - 1) - mid(0)) * (n > 1 ? at / (n - 1) : 0), way, 8, STYLE.mark, cites, 'The time being looked at.'), moves: { why: 'It follows the time being looked at.' } } as SceneElement);
  }
  return before.length ? { els: out, event, words } : null;
}

const source = (drawn: ReadonlyMap<string, StatePicture>): PictureSource => (look) => drawn.get(look) ?? ICON_SOURCE(look);

/** How many moments what happened holds: 1 when they aren't drawn apart. */
export function momentsOf(s: Situation, assets: Readonly<Record<string, Asset>>): number {
  return withPictures(ICON_SOURCE, () => eventMoments(s, undefined, assets, new Map(), false)) ? s.meaning.rep.time.phases.length : 1;
}

/** The scene. */
export function scene(s: Situation, view: View, assets: Readonly<Record<string, Asset>>): Composed {
  const c = view.mode === 'today' ? picture(s.meaning, view.phase, view.look) : drawnOnly(() => withAssets(s, view, view.mode === 'described' ? assets : {}));
  return view.wordless ? rebuilt(c, (els) => els.filter((e) => e.kind !== 'label')) : c;
}

function withAssets(s: Situation, view: View, assets: Readonly<Record<string, Asset>>): Composed {
  const m = s.meaning;
  const drawn = new Map<string, StatePicture>();
  const last = m.rep.time.phases.length - 1;
  const happened = m.rep.statements.filter((x) => ESTABLISHED.includes(x.commitment));
  const now = telling(s, happened.filter((x) => holdsIn(m.rep, x, last)), m.rep.elements, m.looks, assets, drawn);
  const others = m.rep.statements.filter((x) => !ESTABLISHED.includes(x.commitment));
  const styled: Record<string, Told2['styled']> = {};
  const readings = Object.fromEntries(
    Object.entries(m.readings).map(([id, r]) => {
      const looks = { ...m.looks, ...r.looks };
      const t = telling(s, r.statements, [...m.rep.elements, ...r.elements], looks, assets, drawn, undefined, { hows: now.hows, elements: m.rep.elements });
      // How a thing is said to be in what happened holds in an explanation, unless the explanation says more of it.
      styled[id] = { ...now.styled, ...t.styled };
      return [id, { ...r, elements: [...r.elements, ...t.again], statements: t.statements, looks: { ...r.looks, ...t.looks }, words: t.words }];
    }),
  );
  const statements = [...happened.map((x) => now.statements.find((y) => y.id === x.id) ?? x), ...others];
  const words = { ...m.words, ...now.words, ...Object.assign({}, ...Object.values(readings).map((r) => r.words)) } as Record<string, string>;
  const meaning: Meaning = { ...m, rep: { ...m.rep, statements }, looks: { ...m.looks, ...now.looks }, readings, words };
  const shown = Object.keys(m.readings);
  const focus = view.phase === 'explore' && view.look && shown.includes(view.look) ? view.look : null;
  const v: InPlaceView = { phase: view.phase, shown, focus };
  const alt = `What happened: ${m.words['observed']} ${focus ? `Around it, one possible explanation: “${m.words[focus]}”.` : 'Around it, a dashed region, closed.'}`;

  const [c, moments] = withPictures(source(drawn), () => {
    // More than one moment takes more room, to the left, when no explanation is drawn there: the same in every state.
    const wide = shown.every((id) => !depictAround(meaning, readings[id], depictEvent(meaning)).some((e) => /^(frame|lead)-left/.test(e.id)));
    return [composeInPlace(meaning, v, alt), eventMoments({ ...s, meaning: { ...m, words } }, view.moment, assets, drawn, wide)] as const;
  });
  // The composer's own picture of what happened, to be replaced: as it drew it.
  const was = withPictures(source(drawn), () => depictEvent(meaning)).els.map((e) => e.id);
  return rebuilt(
    c,
    (els) => {
      let out = styledAs(styledAs(els, '', now.styled), `${focus}:`, focus ? styled[focus] : {});
      const first = moments ? out.findIndex((e) => was.includes(e.id)) : -1;
      if (moments && first >= 0) {
        out = out.filter((e) => !was.includes(e.id));
        out.splice(first, 0, ...moments.els);
      }
      const at = moments?.event;
      return !at ? out : out.map((e) => (e.id === 'event' ? { ...e, geometry: { type: 'path', d: kit.roundedRect(at.x, at.y, at.w, at.h, 14) } } : e.id === 'observed-heading' && e.kind === 'label' ? { ...e, at: [at.x + 14, e.at[1]] } : e) as SceneElement);
    },
    moments?.words,
  );
}

function rebuilt(c: Composed, change: (els: readonly SceneElement[]) => SceneElement[], words: Readonly<Record<string, string>> = {}): Composed {
  const { id, version, theme, frame, layers, seed } = c.scene;
  return composeScene({ id, version, theme, size: frame as { width: number; height: number }, layers: layers.map((l) => ({ ...l, elements: change(l.elements) })).filter((l) => l.elements.length), alt: c.text['alt'], seed }, { ...c.text, ...words });
}

/** One statement's pair for the words-hidden test: the scene as it is said, and as it would be were it not so. */
export interface Pair {
  id: string;
  says: string;
  phase: InPlacePhase;
  look: string | null;
  so: Situation;
  not: Situation;
}

export function pairsOf(s: Situation): Pair[] {
  return Object.entries(s.test).map(([id, { says, instead, phases }]) => {
    const m = s.meaning;
    const swap = (ss: readonly Statement[]) => ss.flatMap((x) => (x.id === id ? instead : [x]));
    const reading = Object.keys(m.readings).find((r) => m.readings[r].statements.some((x) => x.id === id)) ?? null;
    const kept = (ss: readonly Statement[]) => (phases ? ss.flatMap((x) => (!x.phases?.length ? [x] : x.phases.some((p) => phases.includes(p)) ? [{ ...x, phases: x.phases.filter((p) => phases.includes(p)) }] : [])) : ss);
    const other: Meaning = reading
      ? { ...m, readings: { ...m.readings, [reading]: { ...m.readings[reading], statements: swap(m.readings[reading].statements) } } }
      : { ...m, rep: { ...m.rep, statements: kept(swap(m.rep.statements)), ...(phases ? { time: { phases } } : {}) } };
    return { id, says, phase: reading ? ('explore' as const) : ('event' as const), look: reading, so: s, not: { ...s, meaning: other } };
  });
}

/** The two pictures of a pair, and whether they differ at all. */
export function pairPictures(p: Pair, mode: Mode, assets: Readonly<Record<string, Asset>>): { so: Composed; not: Composed; same: boolean } {
  const view: View = { phase: p.phase, look: p.look, mode, wordless: true };
  const [so, not] = [scene(p.so, view, assets), scene(p.not, view, assets)];
  const seen = (c: Composed) => JSON.stringify(c.scene.layers.flatMap((l) => l.elements.map((e) => ({ ...e, id: '', purpose: 0, enter: 0, exit: 0, moves: 0, names: 0 }))));
  return { so, not, same: seen(so) === seen(not) };
}
