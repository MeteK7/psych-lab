import { Composed, Layer, SceneElement, StyleRef, composeScene, kit } from '../../../shared/visual';
import { Box, Pt, STYLE, bubble, device, person, rect } from '../../../scenes/objects';
import { Clue, Fit, OBSERVED, STORIES, Story, inconclusive } from './worlds-data';

/**
 * Visual Lab, CS3 direction A, "Possible sides" (docs/cs3-experience-proposal.md §4, §5.2, §6): one
 * picture in three parts.
 * - **What you can see** (left): solid and present. You, your phone, your message, and the empty place
 *   where a reply would be. It is drawn by one function that never sees which story is open, so it is
 *   the same in every story; a clue adds what you'd notice to it, again the same in every story.
 * - **What you can't see** (right): behind a dotted edge, closed until a story is opened, then one
 *   possible story drawn in outline only, captioned "Could be: …". Never a reveal.
 * - **The possible stories** (along the foot): five equal places in CS3's fixed order. A clue moves them by
 *   how it bears on each (§5.2): closed and back where it rules a story out, forward or back where it is
 *   informative, barely where it is weak, and not at all where it fits every story.
 * Every story is drawn with the same weight: one outline figure and three outline things, the same style
 * and the same entrance. Drawn from the Visual System's roles and materials only. Lab only.
 */

export const WORLDS_FRAME = { width: 960, height: 600 } as const;
const SEEN: Box = { x: 24, y: 24, w: 440, h: 430 };
const UNSEEN: Box = { x: 496, y: 24, w: 440, h: 430 };
const FLOOR = 432;

/**
 * The possible style: one dashed outline, never filled, for everything on the side you can't see. The
 * same for every story, so none is drawn more vividly than another (§6). Dashed rather than dotted: the
 * dotted line all but vanished at this size in the browser (2026-12-12).
 */
export const COULD: StyleRef = { role: 'context', line: 'regular', dash: 'intended' };
/** What isn't there (the reply, their answer): dotted, in the subject's colour so it reads at this size. Never the possible style. */
const ABSENT: StyleRef = { role: 'subject', line: 'regular', dash: 'tentative' };
const PLACE: StyleRef = { role: 'mid', material: 'tonal', line: 'hair' };
const PLACE_CLOSED: StyleRef = { role: 'context', line: 'fine', dash: 'intended' };
const NOTE_CARD: StyleRef = { role: 'mid', material: 'tonal', line: 'hair' };

/** How far a place moves for each bearing (§5.2): up is forward, down is back. */
export const SHIFT: Readonly<Record<Fit, number>> = { more: -16, 'more-weak': -5, same: 0, 'less-weak': 5, less: 16, out: 30 };

export interface WorldsView {
  /** The story opened on the side you can't see, or none. */
  open: string | null;
  /** The clue tried now, or none. Its response is the only one shown: responses don't add up. */
  clue: Clue | null;
}

const { path, label } = kit;
const r2 = kit.r2;

/** Words the picture uses, by key. */
export function worldsWords(): Record<string, string> {
  return {
    seen: 'What you can see',
    unseen: 'What you can’t see',
    friend: 'Friend',
    closed: 'Closed: open a possible story below.',
    online: 'online 1 hour ago',
    unread: 'Delivered · not read',
    group: 'Group chat: they answered today',
    swamped: '“They’ve been swamped all week.”',
    asked: '“All good? No rush.”',
    ...Object.fromEntries(STORIES.flatMap((s) => [[`could-${s.id}`, `Could be: ${s.reading}`], [`place-${s.id}`, s.short]])),
  };
}

// ---- What you can see: never depends on the story. ----

/** The phone you hold, and its screen. */
const PHONE = { x: 182, y: 78, w: 250, h: 352 } as const;
/** Its screen, as `device` draws it. */
const SCREEN: Box = { x: PHONE.x + PHONE.w * 0.07, y: PHONE.y + PHONE.h * 0.09, w: PHONE.w * 0.86, h: PHONE.h * 0.82 };

export function seenSide(c: Clue | null): SceneElement[] {
  const cites = ['base:observed'];
  const out: SceneElement[] = [
    path('seen-plane', kit.roundedRect(SEEN.x, SEEN.y, SEEN.w, SEEN.h, 18), { role: 'ground', material: 'tonal', line: 'fine' }, cites, 'What you can see: solid, the same whatever the story.'),
    ...person('you', 112, FLOOR, 'holding', 1, cites, 'You, holding your phone.', false, undefined, true),
  ];
  const phone = device('phone', PHONE.x, PHONE.y, PHONE.w, PHONE.h, cites, 'Your phone: where you see what happened.');
  out.push(...phone.els);
  const s = phone.screen;
  out.push(...bubble('mine', s.x + s.w - 158, s.y + 52, 140, 3, 'right', STYLE.key, ['n1'], 'Your message to your friend.'));
  out.push(emptyPlace('reply-place', s.x + 12, s.y + 142, ['n3'], 'Where a reply would be: empty.'));
  if (c) out.push(...clueOnYourSide(c, s));
  return out;
}

function clueOnYourSide(c: Clue, s: Box): SceneElement[] {
  const cites = [c.id];
  switch (c.shows) {
    case 'reread':
      return [path('clue-reread', kit.roundedRect(s.x + s.w - 166, s.y + 45, 158, 70, 12), STYLE.fine, cites, 'Re-read: the same message, the same words.')];
    case 'online':
      return [rect('clue-online-dot', s.x + 12, s.y + 22, 8, 8, 4, STYLE.mark, cites, 'They were online: something you can see.')];
    case 'unread':
      return [];
    case 'group':
      return [...noteCard('clue-group', s, cites, 'In the group chat, their answer: you can see it.')];
    case 'swamped':
      return [...noteCard('clue-swamped', s, cites, 'What a friend told you: you can see it.')];
    case 'ask':
      return [
        path('clue-asked', kit.roundedRect(s.x + s.w - 176, s.y + 198, 164, 34, 10), NOTE_CARD, cites, 'Your question, sent.'),
        emptyPlace('clue-answer', s.x + 12, s.y + 242, cites, 'A place for their answer, which isn’t known yet.'),
      ];
  }
}

/** An empty reply bubble: its outline and tail only, dotted. */
function emptyPlace(id: string, x: number, y: number, cites: readonly string[], why: string): SceneElement {
  const [w, h] = [118, 40];
  const tail = `M${r2(x + 14)} ${r2(y + h - 2)}L${r2(x - 6)} ${r2(y + h + 8)}L${r2(x + 4)} ${r2(y + h - 10)}`;
  return path(id, `${kit.roundedRect(x, y, w, h, 10)}${tail}`, ABSENT, cites, why);
}

function noteCard(id: string, s: Box, cites: readonly string[], why: string): SceneElement[] {
  return [path(id, kit.roundedRect(s.x + 12, s.y + 200, s.w - 24, 56, 10), NOTE_CARD, cites, why)];
}

/** The words on your side: the friend's name, and what a clue lets you read. */
function seenLabels(c: Clue | null): SceneElement[] {
  const s = SCREEN;
  const cites = ['base:observed'];
  const out: SceneElement[] = [
    label('seen-heading', 'seen', [SEEN.x + 16, SEEN.y + 26], 'start', cites, 'Says this side is what you can see.', { tone: 'label', names: ['seen-plane'] }),
    label('friend-name', 'friend', [s.x + (c?.shows === 'online' ? 28 : 12), s.y + 30], 'start', cites, 'Whose conversation this is.', { tone: 'label', names: c?.shows === 'online' ? ['phone-screen', 'clue-online-dot'] : ['phone-screen'] }),
  ];
  if (c?.shows === 'online') out.push(label('clue-online', 'online', [s.x + s.w - 10, s.y + 30], 'end', [c.id], 'They were online.', { tone: 'label', names: ['phone-screen'] }));
  if (c?.shows === 'unread') out.push(label('clue-unread', 'unread', [s.x + s.w - 12, s.y + 128], 'end', [c.id], 'Your message: delivered, not read.', { tone: 'label', names: ['phone-screen', 'mine-shape'] }));
  if (c?.shows === 'group') out.push(label('clue-group-text', 'group', [s.x + 24, s.y + 222], 'start', [c.id], 'What the group chat shows.', { tone: 'label', names: ['clue-group', 'phone-screen'], width: s.w - 44 }));
  if (c?.shows === 'swamped') out.push(label('clue-swamped-text', 'swamped', [s.x + 24, s.y + 222], 'start', [c.id], 'What a friend told you.', { tone: 'label', names: ['clue-swamped', 'phone-screen'], width: s.w - 44 }));
  if (c?.shows === 'ask') out.push(label('clue-asked-text', 'asked', [s.x + s.w - 166, s.y + 220], 'start', [c.id], 'Your question.', { tone: 'label', names: ['clue-asked', 'phone-screen'], width: 150 }));
  return out;
}

// ---- What you can't see: one possible story, in outline only. ----

/** A story's drawing: one outline figure and three outline things, always (equal weight, §6). */
export function storyDrawing(st: Story): SceneElement[] {
  return drawStory(st).map((e) => (e.kind === 'label' ? e : ({ ...e, style: COULD } as SceneElement)));
}

function drawStory(st: Story): SceneElement[] {
  const cites = [st.id];
  const why = (what: string) => `A possible story, never what happened: ${what}`;
  const fx = 590;
  const p = (pts: readonly Pt[], close = true) => `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}${close ? 'Z' : ''}`;
  const box = (x: number, y: number, w: number, h: number, r = 6) => kit.roundedRect(x, y, w, h, r);
  switch (st.id) {
    case 'busy':
      return [
        ...person('story-figure', fx, FLOOR, 'standing', 1, cites, why('them, at a desk.'), true),
        path('story-a', `${box(640, 330, 250, 10, 3)}${p([[656, 340], [656, FLOOR]], false)}${p([[874, 340], [874, FLOOR]], false)}`, COULD, cites, why('a desk.')),
        path('story-b', `${box(672, 262, 100, 62, 5)}${p([[660, 330], [784, 330], [772, 324], [672, 324]])}`, COULD, cites, why('work open on a laptop.')),
        path('story-c', `${box(800, 300, 70, 26, 4)}${box(806, 272, 70, 26, 4)}${box(812, 244, 70, 26, 4)}`, COULD, cites, why('things piling up.')),
      ];
    case 'dont_want':
      return [
        ...person('story-figure', fx, FLOOR, 'holding', 1, cites, why('them, holding their phone.'), true),
        path('story-a', box(650, 196, 96, 160, 14), COULD, cites, why('their phone.')),
        path('story-b', box(664, 220, 70, 36, 9), COULD, cites, why('your message on it.')),
        path('story-c', `${box(664, 280, 70, 34, 9)}${p([[674, 293], [724, 293]], false)}${p([[674, 303], [704, 303]], false)}`, COULD, cites, why('a reply written and held back, not sent.')),
      ];
    case 'properly':
      return [
        ...person('story-figure', fx, FLOOR, 'seated', 1, cites, why('them, sitting down.'), true),
        path('story-a', `${box(576, FLOOR - 50, 56, 8, 3)}${p([[580, FLOOR - 42], [580, FLOOR]], false)}${p([[628, FLOOR - 42], [628, FLOOR]], false)}${p([[576, FLOOR - 50], [572, FLOOR - 120]], false)}`, COULD, cites, why('a chair.')),
        path('story-b', `${box(720, 352, 110, 8, 3)}${p([[775, 360], [775, FLOOR]], false)}${box(744, 340, 62, 12, 4)}`, COULD, cites, why('their phone, put down on a side table.')),
        path('story-c', `${kit.circlePath([820, 240], 34)}${p([[820, 240], [820, 216]], false)}${p([[820, 240], [838, 250]], false)}`, COULD, cites, why('a later time.')),
      ];
    case 'bothered':
      return [
        ...person('story-figure', fx, FLOOR, 'holding', 1, cites, why('them, holding their phone.'), true),
        path('story-a', box(650, 196, 96, 160, 14), COULD, cites, why('their phone.')),
        path('story-b', `${box(664, 220, 70, 50, 9)}${p([[674, 234], [724, 234]], false)}${p([[674, 246], [724, 246]], false)}${p([[674, 258], [704, 258]], false)}`, COULD, cites, why('your message on it.')),
        path('story-c', kit.roundedRect(668, 239, 62, 14, 7), COULD, cites, why('one part of your message, ringed: something in it.')),
      ];
    case 'forgot':
      return [
        ...person('story-figure', fx, FLOOR, 'walking', 1, cites, why('them, on the move.'), true),
        path('story-a', box(680, 150, 150, 260, 16), COULD, cites, why('their phone.')),
        path('story-b', `${box(694, 170, 110, 28, 9)}${box(694, 206, 110, 28, 9)}${box(694, 242, 110, 28, 9)}${box(694, 278, 110, 28, 9)}`, COULD, cites, why('later messages, arriving after yours.')),
        path('story-c', box(694, 352, 110, 40, 9), COULD, cites, why('your message, pushed down out of view.')),
      ];
    default:
      return [];
  }
}

function unseenSide(open: Story | null): { forms: SceneElement[]; labels: SceneElement[] } {
  const cites = ['base:possible'];
  const forms: SceneElement[] = [
    path('unseen-plane', kit.roundedRect(UNSEEN.x, UNSEEN.y, UNSEEN.w, UNSEEN.h, 18), { role: 'mid', material: 'tonal', line: 'hair' }, cites, 'What you can’t see: only possible, closed until a story is opened.'),
    path('unseen-edge', kit.roundedRect(UNSEEN.x, UNSEEN.y, UNSEEN.w, UNSEEN.h, 18), { role: 'subject', line: 'fine', dash: 'tentative' }, cites, 'Its dotted edge: possible, never seen.'),
  ];
  const labels: SceneElement[] = [label('unseen-heading', 'unseen', [UNSEEN.x + 16, UNSEEN.y + 26], 'start', cites, 'Says this side is what you can’t see.', { tone: 'label', names: ['unseen-plane', 'unseen-edge'] })];
  if (!open) {
    labels.push(label('unseen-closed', 'closed', [UNSEEN.x + UNSEEN.w / 2, UNSEEN.y + UNSEEN.h / 2], 'middle', cites, 'Nothing is drawn here until a possible story is opened.', { tone: 'label', names: ['unseen-plane'], width: 300 }));
    return { forms, labels };
  }
  const drawn = together(open.id, storyDrawing(open));
  forms.push(...drawn);
  const lead = drawn.find((e) => e.kind !== 'label')!.id;
  labels.push({
    ...label(`${open.id}:caption`, `could-${open.id}`, [UNSEEN.x + UNSEEN.w / 2, UNSEEN.y + 58], 'middle', [open.id], 'Says this is one possible story, in the exercise’s words.', { tone: 'label', names: ['unseen-plane', 'unseen-edge'], width: 400 }),
    enter: { with: lead },
  } as SceneElement);
  return { forms, labels };
}

/** A story's drawing enters and leaves together, named for the story, led by its first shape. */
function together(id: string, els: SceneElement[]): SceneElement[] {
  const named = els.map((e) => ({ ...e, id: `${id}:${e.id}` }) as SceneElement);
  const lead = named[0];
  return named.map((e) =>
    e === lead
      ? ({ ...e, enter: { effect: 'fade', why: 'A possible story is opened: drawn on the side you can’t see.' }, exit: { effect: 'fade', why: 'It was a possibility, never what happened: it goes.' } } as SceneElement)
      : ({ ...e, enter: { with: lead.id }, exit: { with: lead.id } } as SceneElement),
  );
}

// ---- The possible stories, as equal places along the foot. ----

export const PLACE_SIZE = { w: 176, h: 58, top: 506, step: 192, first: 96 } as const;

export function placeOf(k: number, fit: Fit): { x: number; y: number; w: number; h: number } {
  return { x: PLACE_SIZE.first + k * PLACE_SIZE.step - PLACE_SIZE.w / 2, y: PLACE_SIZE.top + SHIFT[fit], w: PLACE_SIZE.w, h: PLACE_SIZE.h };
}

function places(view: WorldsView): { forms: SceneElement[]; labels: SceneElement[] } {
  const forms: SceneElement[] = [];
  const labels: SceneElement[] = [];
  STORIES.forEach((st, k) => {
    const fit: Fit = view.clue && !view.clue.asks ? (view.clue.fits[st.id] ?? 'same') : 'same';
    const b = placeOf(k, fit);
    const id = `place-${st.id}`;
    forms.push({
      ...path(id, kit.roundedRect(b.x, b.y, b.w, b.h, 12), fit === 'out' ? PLACE_CLOSED : PLACE, [st.id], fit === 'out' ? 'A possible story this clue rules out: closed and back, still there.' : 'A possible story: one equal place each.'),
      moves: { why: 'It moves by how the clue bears on this story.' },
    } as SceneElement);
    labels.push(label(`${id}-name`, id, [b.x + b.w / 2, b.y + 25], 'middle', [st.id], 'Names the possible story.', { tone: 'label', names: [id], width: b.w - 20 }));
    if (view.open === st.id)
      forms.push({ ...path('place-open', kit.roundedRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 15), STYLE.fine, ['base:possible'], 'The story opened above.'), moves: { why: 'It follows the story opened.' } } as SceneElement);
  });
  return { forms, labels };
}

// ---- The picture. ----

export function composeWorlds(view: WorldsView): Composed {
  const open = view.open ? (STORIES.find((s) => s.id === view.open) ?? null) : null;
  const unseen = unseenSide(open);
  const strip = places(view);
  const layers: Layer[] = [
    { id: 'seen', plane: 'subject', elements: seenSide(view.clue) },
    { id: 'unseen', plane: 'subject', elements: unseen.forms },
    { id: 'places', plane: 'subject', elements: strip.forms },
    { id: 'labels', plane: 'annotation', elements: [...seenLabels(view.clue), ...unseen.labels, ...strip.labels] },
  ];
  return composeScene({ id: 'lab.cs3-worlds.sides', version: 1, theme: 'cognitive', size: WORLDS_FRAME, layers, alt: worldsAlt(view), seed: 'cs3-worlds' }, worldsWords());
}

/** The text alternative: what each part shows now (draft wording, for review). */
export function worldsAlt(view: WorldsView): string {
  const open = view.open ? STORIES.find((s) => s.id === view.open) : null;
  const c = view.clue;
  const seen: Record<string, string> = {
    reread: 'Your message is ringed: the same words as before.',
    online: 'Next to their name: online 1 hour ago.',
    unread: 'Under your message: delivered, not read.',
    group: 'Below it: in the group chat, they answered today.',
    swamped: 'Below it: a friend’s message, “They’ve been swamped all week.”',
    ask: 'Below it: your question, “All good? No rush.”, and an empty place for their answer.',
  };
  const parts = [
    `Left, what you can see, drawn solid: you, holding your phone; your message to your friend (${OBSERVED}), and the empty place where a reply would be.`,
    c ? seen[c.shows] : '',
    open ? `Right, behind a dotted edge, what you can’t see: one possible story, drawn in outline only. Could be: “${open.reading}”` : 'Right, behind a dotted edge, what you can’t see: closed.',
    `Along the foot, ${STORIES.length} possible stories as equal places.`,
    c && !c.asks && inconclusive(c) ? 'None of them moved.' : '',
  ];
  return parts.filter(Boolean).join(' ');
}
