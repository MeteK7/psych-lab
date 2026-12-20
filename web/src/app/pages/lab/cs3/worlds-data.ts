import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';

/**
 * Visual Lab, CS3 experience prototypes (2026-12-12; docs/cs3-experience-proposal.md §12): the possible
 * stories, clues and replies for "A friend hasn't replied", shared by direction A ("Possible sides") and
 * direction C ("If it were true…"), and the rules both follow. Lab-only drafts for the content review:
 * nothing here is content, and nothing is saved or sent.
 */

const SCENARIO = CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === 'no_reply')!;

/** What happened, in the exercise's own words. */
export const OBSERVED = SCENARIO.text;

/** One possible story: CS3's reading, with the definition that makes clues decidable (§5.1). */
export interface Story {
  id: string;
  /** The reading as CS3 words it (content v5). */
  reading: string;
  /** A short name, for the places along the picture's foot and the comparison's columns. */
  short: string;
  /** What is true in this story, for authors and reviewers. Shown in the Lab notes, never as fact on screen. */
  definition: string;
  /** The feared reading (content `kind`): used only by the review checks and the close, never for order. */
  feared: boolean;
}

const SHORT: Readonly<Record<string, string>> = {
  busy: 'A lot going on',
  dont_want: 'Don’t want to talk',
  properly: 'Reply properly later',
  bothered: 'Something bothered them',
  forgot: 'Saw it and forgot',
};

const DEFINITION: Readonly<Record<string, string>> = {
  busy: 'Their days are full; your message is waiting with everything else, opened or not.',
  dont_want: 'They’d rather not talk with you at the moment, and are holding back.',
  properly: 'They read it and are keeping it for when they can give it proper attention.',
  bothered: 'They read it, something in it bothered them a little, and they haven’t answered yet.',
  forgot: 'They read it at a bad moment, meant to answer, and it slipped their mind.',
};

/** The stories in CS3's fixed mixed order (content v5): the order never depends on which is feared. */
export const STORIES: readonly Story[] = SCENARIO.readings.map((r) => ({
  id: r.id,
  reading: r.text,
  short: SHORT[r.id],
  definition: DEFINITION[r.id],
  feared: r.kind === 'feared',
}));

export function story(id: string): Story {
  return STORIES.find((s) => s.id === id)!;
}

/**
 * How a clue bears on one story (§5.1): it rules it out; it is clearly (`more` / `less`) or slightly
 * (`-weak`) more or less expected than in the others; or it is about as expected (`same`).
 */
export type Fit = 'out' | 'less' | 'less-weak' | 'same' | 'more-weak' | 'more';
export type Strength = 'rules-out' | 'informative' | 'weak' | 'inconclusive';

export function strengthOf(fit: Fit): Strength {
  return fit === 'out' ? 'rules-out' : fit === 'more' || fit === 'less' ? 'informative' : fit === 'same' ? 'inconclusive' : 'weak';
}

/** What a clue adds to your side of the picture: the same in every story. */
export type Shows = 'reread' | 'online' | 'group' | 'swamped' | 'unread' | 'ask';

export interface Clue {
  id: string;
  /** Direction A: what you could do or notice. */
  label: string;
  /** Direction C: the same thing, as what you'd expect if your reading were true, after "I'd expect". */
  expect: string;
  /** A premise the clue needs, stated with it (§12.2). */
  premise?: string;
  /** Asking: it adds a reply slot and moves no story (§5.3). */
  asks?: true;
  shows: Shows;
  /** Its bearing on each story, by story id. Asking has none. */
  fits: Readonly<Record<string, Fit>>;
}

const all = (fit: Fit): Record<string, Fit> => Object.fromEntries(STORIES.map((s) => [s.id, fit]));

/** The clue set (§12.3): two that people reach for and that fit everything, one often misread, one informative, one that rules out, and asking. */
export const CLUES: readonly Clue[] = [
  { id: 'reread', label: 'Re-read your message', expect: 'my message to read differently now', shows: 'reread', fits: all('same') },
  { id: 'online', label: 'See they were online an hour ago', expect: 'them to have been online', shows: 'online', fits: all('same') },
  {
    id: 'group',
    label: 'See they’ve answered the group chat today',
    expect: 'them to answer the group chat but not me',
    shows: 'group',
    fits: { ...all('same'), busy: 'less-weak' },
  },
  {
    id: 'swamped',
    label: 'Hear from a friend that they’ve been swamped all week',
    expect: 'to hear they’ve been swamped',
    shows: 'swamped',
    fits: { ...all('same'), busy: 'more', properly: 'more-weak', forgot: 'more-weak' },
  },
  {
    id: 'unread',
    label: 'See your message still shows as not read',
    expect: 'my message to stay unread',
    premise: 'Your chat app shows when a message has been read.',
    shows: 'unread',
    fits: { ...all('same'), busy: 'more-weak', properly: 'out', bothered: 'out', forgot: 'out' },
  },
  { id: 'ask', label: 'Ask: “All good? No rush.”', expect: 'a short reply, or a later one', asks: true, shows: 'ask', fits: {} },
];

export function clue(id: string): Clue {
  return CLUES.find((c) => c.id === id)!;
}

/** Whether a clue fits every story alike: then nothing moves (§5.2). Asking isn't a clue of this kind. */
export function inconclusive(c: Clue): boolean {
  return !c.asks && STORIES.every((s) => (c.fits[s.id] ?? 'same') === 'same');
}

/** The strongest bearing a clue has on any story. */
export function strongest(c: Clue): Strength | null {
  if (c.asks) return null;
  const order: Strength[] = ['rules-out', 'informative', 'weak', 'inconclusive'];
  const got = STORIES.map((s) => strengthOf(c.fits[s.id] ?? 'same'));
  return order.find((x) => got.includes(x)) ?? 'inconclusive';
}

/** A reply that asking might bring, and the stories it could come from (§12.4). */
export interface Reply {
  text: string;
  likely: readonly string[];
  possible: readonly string[];
}

export const REPLIES: readonly Reply[] = [
  { text: '“Sorry! Crazy week, I’ll reply properly soon.”', likely: ['busy', 'properly'], possible: ['forgot', 'bothered', 'dont_want'] },
  { text: '“Oh no, I totally forgot, sorry!”', likely: ['forgot'], possible: ['busy', 'bothered', 'dont_want'] },
  { text: '“All good 🙂”', likely: [], possible: ['busy', 'dont_want', 'properly', 'bothered', 'forgot'] },
  { text: '“Actually, can we talk about what you said?”', likely: ['bothered'], possible: [] },
  { text: 'No reply to this either', likely: [], possible: ['busy', 'dont_want', 'forgot'] },
];

export const ASK_LINE = 'Asking adds their answer to what you know: usually more than guessing gives. It may still not tell you everything.';

/** What the response to a clue says, in words: the text alternative, never a strength label (§5.2). */
export function responseText(c: Clue): string {
  if (c.asks) return 'Your question is added on your side, with a space for their answer. No story moves: the answer isn’t known yet.';
  if (inconclusive(c)) return 'Nothing moved: this fits every story alike.';
  const by = (fits: Fit[]) => STORIES.filter((s) => fits.includes(c.fits[s.id] ?? 'same')).map((s) => s.short);
  const parts: string[] = [];
  const out = by(['out']);
  const forward = by(['more']);
  const slightlyForward = by(['more-weak']);
  const back = by(['less']);
  const slightlyBack = by(['less-weak']);
  if (out.length) parts.push(`Closed, as it can’t happen in these stories: ${out.join(', ')}.`);
  if (forward.length) parts.push(`Came forward: ${forward.join(', ')}.`);
  if (slightlyForward.length) parts.push(`Came forward slightly: ${slightlyForward.join(', ')}.`);
  if (back.length) parts.push(`Moved back: ${back.join(', ')}.`);
  if (slightlyBack.length) parts.push(`Moved back slightly: ${slightlyBack.join(', ')}.`);
  const still = by(['same']);
  if (still.length) parts.push(`Didn’t move: ${still.join(', ')}.`);
  return parts.join(' ');
}

// ---- Adaptive rules (§8): on answers already given; nothing recorded. ----

/** How many other stories to open (A) or compare (C) before moving on: one when the person started unsure. */
export function othersNeeded(certainty: number | null): number {
  return certainty !== null && certainty <= 3 ? 1 : 2;
}

/** After two inconclusive clues in a row, one prompt; null otherwise. */
export function nudge(tried: readonly string[]): string | null {
  const last = tried.slice(-2).map(clue);
  return last.length === 2 && last.every(inconclusive) ? 'Is there anything that would only happen in one of these stories?' : null;
}

// ---- Deciding, leaving it open, the close (§7, §12.6). ----

export const FIND = CS_NOT_ENOUGH_V5.find;
export const KEEP = CS_NOT_ENOUGH_V5.after.keep;
export const KEEP_HEADING = CS_NOT_ENOUGH_V5.after.keep_heading;
export const UNCOMFORTABLE = 'Not knowing can be uncomfortable. That’s normal, and it’s part of what this is about.';
export const WHEN = ['tonight', 'tomorrow', 'the end of the week'] as const;
export const THEN = ['ask', 'let it go'] as const;

/** Whether the bounded "leave it open" step is offered: after waiting or leaving it. */
export function offersBound(find: string | null): boolean {
  return find === 'wait' || find === 'leave';
}

/** The close's lines, from the choice and the first reading (§12.6). */
export function closingLines(find: string | null, first: string | null): string[] {
  const lines: string[] = [];
  if (find === 'wait' || find === 'leave') lines.push('You don’t know yet, on purpose.');
  else if (find === 'ask' || find === 'check') lines.push('You’ve chosen a way to find out.');
  if (first && !story(first).feared) lines.push('Your reading may well be right.');
  return lines;
}

// ---- Direction C: how expected a sign is in each story (§12.5), from the same table. ----

/** 0 can't happen · 1 less expected · 2 slightly less · 3 about as expected · 4 slightly more · 5 more expected. */
const LEVEL: Readonly<Record<Fit, number>> = { out: 0, less: 1, 'less-weak': 2, same: 3, 'more-weak': 4, more: 5 };

export function level(c: Clue, storyId: string): number {
  return LEVEL[c.fits[storyId] ?? 'same'];
}

export const LEVEL_WORDS = ['wouldn’t happen', 'less expected', 'slightly less expected', 'about as expected', 'slightly more expected', 'more expected'] as const;

/**
 * The other stories in which a sign would show about as much as in yours (at most slightly less), or more:
 * where it can't tell them apart.
 */
export function alsoIn(c: Clue, mine: string): Story[] {
  return STORIES.filter((s) => s.id !== mine && level(c, s.id) >= level(c, mine) - 1);
}

/** Whether a sign tells your story apart from at least one other: some story expects it clearly less, or can't have it. */
export function separates(c: Clue, mine: string): boolean {
  return STORIES.some((s) => s.id !== mine && level(c, mine) - level(c, s.id) >= 2);
}
