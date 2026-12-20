import { CS_NOT_ENOUGH, fill } from '../../../content';
import type { StepId } from '../../flow/conditions';
import type { StepOutcome } from '../../flow/step-outcome';

/**
 * CS3 · Not enough to go on: its fixed rules (docs/cs3-v7-full-description.md).
 * Everything the exercise decides depends on what the person chooses, never on what they write: their own
 * words are only shown back to them. Pure functions, so every path can be tested without the page.
 */
/** A text that differs when the situation is an imagined one. */
export type Worded = string | { own: string; imagined: string };

export type Doing = 'watch' | 'replay' | 'check' | 'distance' | 'nice' | 'others' | 'own' | 'none';
export type Choice = 'ask' | 'check' | 'wait' | 'leave' | 'go';

export interface Answers {
  /** One of the six situations, when imagined; null for the person's own. */
  situation: string | null;
  telling: string;
  before: number | null;
  noIdea: boolean;
  /** Step 2: which words of the telling (by position) are the person's own idea. */
  marked: readonly number[];
  sorted: boolean;
  /** What happened, once edited; null while it is still what the unmarked words leave. */
  happened: string | null;
  know: string;
  hasUnmarkedIdea: boolean | null;
  ideaText: string;
  basis: string | null;
  doing: Doing | null;
  doingOwn: string;
  change: readonly string[];
  helped: string | null;
  learned: string;
  want: string | null;
  wantOwn: string;
  wouldChange: string | null;
  source: string | null;
  choice: Choice | null;
  message: string;
  messageRead: boolean;
  messageMarked: readonly number[];
  messageChecked: boolean;
  /** Rewritten after looking for words that state the idea as settled. */
  messageChanged: boolean;
  when: string | null;
  checkWhat: string;
  checkHelp: string;
  checkNothing: boolean;
  until: string | null;
  untilOwn: string;
  then: string | null;
  /** "I don't know …", once edited. */
  dontKnow: string | null;
  canDo: string;
  carryOn: boolean;
  goWhat: string;
  goCarryOn: boolean;
  goAgain: string;
  goNothing: boolean;
  /** Step 6: an alternative by its text, 'right' (nothing else) or 'own'. */
  rather: string | null;
  ratherOwn: string;
  helps: string | null;
  helpsOwn: string;
  /** The sentence for the next time, once edited. */
  sentence: string | null;
  now: number | null;
}

export const NO_ANSWERS: Answers = {
  situation: null, telling: '', before: null, noIdea: false,
  marked: [], sorted: false, happened: null, know: '', hasUnmarkedIdea: null, ideaText: '', basis: null,
  doing: null, doingOwn: '', change: [], helped: null, learned: '',
  want: null, wantOwn: '', wouldChange: null, source: null, choice: null,
  message: '', messageRead: false, messageMarked: [], messageChecked: false, messageChanged: false, when: null,
  checkWhat: '', checkHelp: '', checkNothing: false, until: null, untilOwn: '', then: null,
  dontKnow: null, canDo: '', carryOn: false, goWhat: '', goCarryOn: false, goAgain: '', goNothing: false,
  rather: null, ratherOwn: '', helps: null, helpsOwn: '', sentence: null, now: null,
};

const c = CS_NOT_ENOUGH;
const written = (text: string): boolean => text.trim().length > 0;
const label = (options: readonly { id: string; label: string }[], id: string | null): string => options.find((o) => o.id === id)?.label ?? '';

export function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/** The marked words as the person wrote them, neighbours together, without punctuation at the ends. */
export function markedPhrases(text: string, marked: readonly number[]): string[] {
  const phrases: string[] = [];
  let last = -2;
  words(text).forEach((word, i) => {
    if (!marked.includes(i)) return;
    if (i === last + 1) phrases[phrases.length - 1] += ` ${word}`;
    else phrases.push(word);
    last = i;
  });
  return phrases.map((p) => p.replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '')).filter(Boolean);
}

export const quoted = (phrases: readonly string[]): string => phrases.map((p) => `“${p}”`).join(', ');

/** The telling without the marked words; empty when no real word is left. */
export function leftOver(text: string, marked: readonly number[]): string {
  const rest = words(text).filter((_, i) => !marked.includes(i)).join(' ');
  return /[\p{L}\p{N}]/u.test(rest) ? rest : '';
}

export const imagined = (a: Answers): boolean => a.situation !== null;
export const worded = (a: Answers, text: Worded): string => (typeof text === 'string' ? text : imagined(a) ? text.imagined : text.own);

/** Whether the person has an idea of what's going on: words they marked, or one they wrote when asked. */
export const hasIdea = (a: Answers): boolean => markedPhrases(a.telling, a.marked).length > 0 || (asksForIdea(a) && a.hasUnmarkedIdea === true && written(a.ideaText));
/** Nothing marked, though a rating was given: they are asked whether they have an idea. */
export const asksForIdea = (a: Answers): boolean => a.sorted && markedPhrases(a.telling, a.marked).length === 0 && !a.noIdea;
export function idea(a: Answers): string {
  const phrases = markedPhrases(a.telling, a.marked);
  return phrases.length ? quoted(phrases) : hasIdea(a) ? a.ideaText.trim() : '';
}

export const happened = (a: Answers): string => (markedPhrases(a.telling, a.marked).length ? (a.happened ?? leftOver(a.telling, a.marked)) : a.telling).trim();
/** What else they know, with what they add in Step 3. */
export const known = (a: Answers): string[] => [a.know, learnedMore(a) ? a.learned : ''].map((t) => t.trim()).filter(Boolean);

export const isDoing = (a: Answers): boolean => a.doing !== null && a.doing !== 'none';
/** What they do helped them know more. Only for a real situation: an imagined one can't have taught them anything. */
export const learnedMore = (a: Answers): boolean => isDoing(a) && !imagined(a) && a.helped === 'yes';
/** "Go by what I know" is offered to those who say they have enough to go on, or have learned more since. */
export const canGoByWhatTheyKnow = (a: Answers): boolean => (hasIdea(a) && a.basis === 'enough') || learnedMore(a);

export const wantsNothing = (a: Answers): boolean => a.want === 'nothing';
/** The choice in force: a choice that isn't offered (any more) doesn't count. */
export function choice(a: Answers): Choice | null {
  if (a.choice === 'go' && !canGoByWhatTheyKnow(a)) return wantsNothing(a) ? 'leave' : null;
  if (!wantsNothing(a)) return a.choice;
  if (!canGoByWhatTheyKnow(a)) return 'leave';
  return a.choice === 'go' || a.choice === 'leave' ? a.choice : null;
}

/** The text after "What would be different?": one, for what they ticked. */
export function changeFollow(a: Answers): Worded | null {
  const f = c.doing.change_follow;
  if (a.change.includes('do')) return a.change.includes('feel') ? f.both : f.do;
  if (a.change.includes('feel')) return f.feel;
  if (a.change.includes('neither')) return f.neither;
  return a.change.includes('unsure') ? f.unsure : null;
}

/** "Neither" and "I'm not sure" stand alone; the other two go together. */
export function toggleChange(change: readonly string[], id: string): string[] {
  if (change.includes(id)) return change.filter((x) => x !== id);
  const together = ['do', 'feel'];
  return together.includes(id) ? [...change.filter((x) => together.includes(x)), id] : [id];
}

/**
 * The text about what they do: after "Not really" or "I can't tell"; for keeping distance and being extra
 * nice after any answer, because the other person may notice.
 */
export function aboutDoing(a: Answers): string | null {
  if (!isDoing(a) || !a.helped) return null;
  const doing = a.doing as Exclude<Doing, 'none'>;
  const always = doing === 'distance' || doing === 'nice';
  return always || a.helped === 'no' || a.helped === 'cant_tell' ? c.doing.about[doing] : null;
}

/** What they do, as it reads inside a sentence. */
export const doingPhrase = (a: Answers): string => c.doing.options.find((o) => o.id === a.doing)?.phrase ?? '';
export const wantPhrase = (a: Answers): string => (a.want === 'own' ? a.wantOwn.trim() : (c.find.want.find((w) => w.id === a.want)?.phrase ?? ''));
export const dontKnow = (a: Answers): string => a.dontKnow ?? wantPhrase(a);

/** Whether Step 6 asks for an alternative: not when they said it has another purpose. */
export const asksRather = (a: Answers): boolean => isDoing(a) && a.helped !== 'other';
export const asksAgain = (a: Answers): boolean => a.before !== null && hasIdea(a);

/** The sentence for the next time, put together from their choices; empty until there is one. */
export function composedSentence(a: Answers): string {
  if (a.doing === 'none') {
    if (!a.helps || a.helps === 'nothing') return '';
    const text = a.helps === 'own' ? a.helpsOwn.trim() : label(c.later.helps, a.helps);
    return text ? fill(c.later.helps_sentence, { words: text.replace(/\.$/, '') }) : '';
  }
  if (!isDoing(a)) return '';
  const rather = a.rather === 'own' ? a.ratherOwn.trim() : a.rather;
  if (asksRather(a) && !rather) return '';
  const doing = a.doing === 'own' ? fill(c.later.own_doing, { words: a.doingOwn.trim() }) : doingPhrase(a);
  const cue = fill(hasIdea(a) ? c.later.cue : c.later.cue_no_idea, { doing });
  return asksRather(a) && rather !== 'right' ? `${cue} ${fill(c.later.cue_rather, { rather: rather!.replace(/\.$/, '') })}` : cue;
}
export const sentence = (a: Answers): string => (composedSentence(a) ? (a.sentence ?? composedSentence(a)).trim() : '');

/** Whether a step has what it needs to go on. */
export function ready(step: StepId, a: Answers): boolean {
  switch (step) {
    case 'cs3_tell':
      return written(a.telling) && (a.before !== null || a.noIdea);
    case 'cs3_sort':
      if (!a.sorted) return false;
      if (asksForIdea(a) && a.hasUnmarkedIdea === null) return false;
      if (asksForIdea(a) && a.hasUnmarkedIdea && !written(a.ideaText)) return false;
      return !hasIdea(a) || (written(happened(a)) && a.basis !== null);
    case 'cs3_doing':
      if (a.doing === null || (a.doing === 'own' && !written(a.doingOwn))) return false;
      return a.doing === 'none' || ((!hasIdea(a) || a.change.length > 0) && a.helped !== null);
    case 'cs3_find_out':
      if (a.want === null || (a.want === 'own' && !written(a.wantOwn))) return false;
      return choice(a) !== null && (wantsNothing(a) || (a.wouldChange !== null && a.source !== null));
    case 'cs3_step':
      switch (choice(a)) {
        case 'ask':
          return written(a.message) && a.when !== null && (!hasIdea(a) || a.messageChecked);
        case 'check':
          return written(a.checkWhat) && (a.checkNothing || written(a.checkHelp));
        case 'wait':
          return a.until !== null && (a.until !== 'own' || written(a.untilOwn)) && a.then !== null;
        case 'leave':
          return a.carryOn || written(a.canDo);
        case 'go':
          return (a.goCarryOn || written(a.goWhat)) && (a.goNothing || written(a.goAgain));
        default:
          return false;
      }
    case 'cs3_later':
      if (asksAgain(a) && a.now === null) return false;
      if (a.doing === 'none' && a.helps === 'nothing') return true;
      return written(composedSentence(a));
    default:
      return false;
  }
}

/**
 * What a step reports, as before v7: the situation's id (never its words), what they chose to do, and how
 * sure they were and are. Nothing else is recorded; Try it keeps none of it.
 */
export function outcome(step: StepId, a: Answers): StepOutcome {
  switch (step) {
    case 'cs3_tell':
      return { result: { scenario: a.situation ?? 'own' }, ...(a.before === null ? {} : { ratings: { cs3_certainty_pre: a.before } }) };
    case 'cs3_find_out':
      return { result: { choice: choice(a) } };
    case 'cs3_later':
      return { result: {}, ...(asksAgain(a) && a.now !== null ? { ratings: { cs3_certainty_post: a.now } } : {}) };
    default:
      return { result: {} };
  }
}

/** The end page's "What you did here": only what this person's own answers show. */
export function whatTheyDid(a: Answers): string[] {
  const d = c.end.did;
  const lines: string[] = [hasIdea(a) ? d.separated : d.left_open];
  if (hasIdea(a) && a.basis === 'enough') lines.push(d.enough);
  if (hasIdea(a) && (a.basis === 'open' || a.basis === 'points') && !learnedMore(a)) lines.push(d.not_settled);

  const doing = a.doing === 'own' ? c.end.own_doing : doingPhrase(a);
  // Getting on with things: they weren't asked whether it would help.
  if (imagined(a)) lines.push(a.doing === 'none' ? d.imagined_getting_on : d.imagined);
  else if (a.doing === 'none') lines.push(d.getting_on);
  else if (a.helped === 'yes') lines.push(fill(d.helped, { doing }));
  else if (a.helped === 'no') lines.push(fill(d.not_helped, { doing }));
  else if (a.helped === 'other') lines.push(fill(d.other_purpose, { doing }));

  switch (choice(a)) {
    case 'ask': lines.push(d.ask); break;
    case 'check': lines.push(a.checkNothing ? d.check : d.check_named); break;
    case 'wait': lines.push(d.wait); break;
    case 'leave': lines.push(a.carryOn ? d.carry_on : d.leave); break;
    case 'go': lines.push(d.go); break;
  }
  return lines;
}

function nextStep(a: Answers): string {
  const s = c.end.steps;
  switch (choice(a)) {
    case 'ask':
      return [fill(s.ask, { message: a.message.trim() }), fill(s.ask_when, { when: label(c.step.ask.when, a.when) })].join('\n');
    case 'check':
      return [fill(s.check, { what: a.checkWhat.trim() }), ...(a.checkNothing ? [] : [fill(s.check_help, { help: a.checkHelp.trim() })])].join('\n');
    case 'wait':
      return [
        fill(s.wait, { until: a.until === 'own' ? a.untilOwn.trim() : label(c.step.wait.until, a.until) }),
        fill(s.wait_then, { then: label(c.step.wait.then, a.then) }),
      ].join('\n');
    case 'leave':
      return a.carryOn ? c.step.leave.carry_on : fill(s.leave, { what: a.canDo.trim() });
    case 'go':
      return [
        fill(s.go, { what: a.goCarryOn ? c.step.go.carry_on : a.goWhat.trim() }),
        ...(a.goNothing ? [] : [fill(s.go_again, { again: a.goAgain.trim() })]),
      ].join('\n');
    default:
      return '';
  }
}

/** The note: only the lines the person filled in. */
export function note(a: Answers): { label: string; text: string }[] {
  const e = c.end;
  // Where "I don't know …" was asked and changed, the changed words are what they'd like to know.
  const changed = choice(a) === 'leave' ? (a.dontKnow?.trim() ?? '') : '';
  const want = wantsNothing(a) ? '' : changed || (a.want === 'own' ? a.wantOwn.trim() : label(c.find.want, a.want));
  return [
    { label: e.happened, text: happened(a) },
    { label: e.know, text: known(a).join('\n') },
    { label: e.idea, text: idea(a) },
    { label: e.want, text: want },
    { label: e.step, text: nextStep(a) },
    { label: e.later, text: sentence(a) },
  ].filter((line) => line.text);
}
