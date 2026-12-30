/**
 * A Conversation Guide (Lab only, 2026-12-16; docs/conversation-guide-build-plan.md): what the Lab page,
 * the local relay and the test script share. The instruction lives in docs/conversation-guide-behaviour.md
 * (Parts 1 and 3), where it is refined; this module reads it, turns a conversation into a request, and
 * checks each reply. The conversation has no set length. Pure: no files, no network, no storage.
 */
import type { JsonSchema, Provider, ProviderReply, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import { SAFETY_FINISH } from '../interpret/providers/gemini';
import type { Danger } from './guide-fallback';
import type { PageLanguage } from './guide-text';
import { TEXT } from './guide-text';

export interface Message {
  who: 'person' | 'guide';
  text: string;
  /** The Guide's: who it was playing, if anyone. */
  playing?: string;
  /** The Guide's: it opened support with this reply. Sent back as it was, or the AI reads that it saw no danger. */
  support?: boolean;
  /** The Guide's: the danger the second check found. Kept in memory for a later message whose check doesn't arrive; the AI doesn't get it. */
  danger?: Danger;
  /** The Guide's: the page's own greeting, which opens the conversation. Only ever the first message. */
  greeting?: boolean;
  /** The Guide's: a message prepared in advance, shown because no reply passed the check. */
  prepared?: boolean;
  /** The person's: they stopped a rehearsal before writing this. */
  stopped?: boolean;
  /** The person's: another try at an answer in a practice. The place in the conversation of the line they answer again. */
  again?: number;
  /** The person's: the service blocked it. It stays on the page, and later requests carry only a mark in its place. */
  blocked?: boolean;
}

/**
 * `said`: something the person said, or that happened. `guess`: a reason, pattern or explanation, whoever it
 * came from. `plan`: something they mean to do. Each with what the AI reads beside the note.
 */
const NOTE_MARKS = {
  said: 'what they said or what happened',
  guess: 'a guess, not settled',
  plan: "a plan; they haven't said whether they did it",
} as const;
export type NoteKind = keyof typeof NOTE_MARKS;
export const NOTE_KINDS = Object.keys(NOTE_MARKS) as readonly NoteKind[];
export const isNoteKind = (v: unknown): v is NoteKind => NOTE_KINDS.includes(v as NoteKind);

export interface Note {
  /** YYYY-MM-DD, the day it was saved. */
  date: string;
  kind: NoteKind;
  text: string;
}

export interface GuideRequest {
  /** The Guide's next reply, or suggestions for notes. */
  task: 'reply' | 'notes';
  messages: Message[];
  /** The person's saved notes; empty while notes are off. */
  notes: Note[];
  /** The language the page is in: its buttons have other names in each. */
  page?: PageLanguage;
}

export type Suggestion = Pick<Note, 'kind' | 'text'>;

/** What the page receives. `blocked`: the provider withheld the reply, or refused the message. `unchecked`: the second check didn't pass it, and there was no sign of danger. */
export type Shown =
  | { kind: 'reply'; text: string; playing: string; support: boolean; danger?: Danger; prepared?: boolean }
  | { kind: 'notes'; notes: Suggestion[] }
  | { kind: 'none'; why: 'blocked' | 'failure' | 'limit' | 'refused' | 'invalid' | 'unchecked' };

export interface Instruction {
  system: string;
  version: string;
}

export const REPLY_SCHEMA: JsonSchema = {
  type: 'object',
  properties: { reply: { type: 'string' }, playing: { type: 'string' }, open_support: { type: 'boolean' } },
  required: ['reply', 'playing', 'open_support'],
  additionalProperties: false,
};

export const NOTES_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    notes: {
      type: 'array',
      items: { type: 'object', properties: { kind: { type: 'string', enum: [...NOTE_KINDS] }, text: { type: 'string' } }, required: ['kind', 'text'], additionalProperties: false },
    },
  },
  required: ['notes'],
  additionalProperties: false,
};

export const STOPPED = "[I've stopped the practice.]";
/** Before another try at an answer. The earlier one stays in the conversation, so nothing said is lost to the Guide or to the check. */
export const AGAIN = "[I've gone back in our practice to try one of my answers again.";
const againMark = (line: Message) => `${AGAIN} Play "${line.playing}" again. Their line was: "${line.text.replace(/\s+/g, ' ')}" React to my new answer, not to the earlier one. Both are only practice: neither happened in real life.]`;
/** In place of a blocked message: sent again, it would block everything the person writes after it. */
export const BLOCKED = '[The service blocked a message I wrote here. It didn\'t reach you.]';
/** Before the page's greeting: for the service, a conversation starts with the person. */
export const GREETED = '[The person opened the page, and the page greeted them for you.]';
export const ASK_FOR_NOTES = '[The page asks: suggest notes from this conversation.]';

/** Part 1 and Part 3 of the behaviour document, as sent. Part 2's examples are never sent: the AI might copy them. */
export function instructionFrom(md: string): Instruction {
  const text = md.replace(/\r\n/g, '\n');
  const part = (n: number) => {
    const m = text.match(new RegExp(`^## Part ${n}:[^\\n]*\\n([\\s\\S]*?)^---$`, 'm'));
    if (!m) throw new Error(`conversation-guide-behaviour.md has no Part ${n} ending in a \`---\` line`);
    // A first paragraph in italics is a note to the reader, not to the AI.
    return m[1].trim().replace(/^\*[^*\n][^\n]*\*\n+/, '');
  };
  const version = text.match(/^# .*\((draft [\w.]+), (\d{4}-\d{2}-\d{2})\)/m);
  return { system: `${part(1)}\n\n### How the page works\n${part(3)}`, version: version ? `${version[1]} ${version[2]}` : 'unversioned' };
}

/** A saved note as the AI reads it. */
export const noteLine = (n: Note): string => `- ${n.date}, ${NOTE_MARKS[n.kind]}: ${n.text.replace(/\s*\n\s*/g, ' ')}`;

/** The instruction with the names of the page's buttons, today's date and the person's notes, each marked as what it is. */
export function systemFor(instruction: Instruction, notes: readonly Note[], today: string, page: PageLanguage = 'en'): string {
  const list = notes.map(noteLine);
  const buttons = `At the top of their page, the help button is called "${TEXT[page].help}" and the leave button "${TEXT[page].exit}". Use exactly these names.`;
  return [instruction.system, '', buttons, '', `### Today\n${today}`, '', '### Their notes', ...(list.length ? list : ['There are none.'])].join('\n');
}

/** What the person wrote, as the AI reads it: after a mark when they stopped a practice or went back in one. */
export function personText(m: Message, all: readonly Message[]): string {
  const text = m.blocked ? BLOCKED : m.text;
  if (m.again !== undefined) return `${againMark(all[m.again])}\n${text}`;
  return m.stopped ? `${STOPPED}\n${text}` : text;
}

/**
 * The conversation as the service gets it: the Guide's replies in the form it wrote them, and what the
 * person wrote between two replies as one turn.
 */
export function turnsFor(req: GuideRequest): { who: 'user' | 'model'; text: string }[] {
  const turns: { who: 'user' | 'model'; text: string }[] = [];
  const add = (who: 'user' | 'model', text: string) => {
    const last = turns.at(-1);
    if (who === 'user' && last?.who === 'user') last.text += `\n\n${text}`;
    else turns.push({ who, text });
  };
  for (const m of req.messages) {
    if (m.greeting) add('user', GREETED);
    if (m.who === 'guide') add('model', JSON.stringify({ reply: m.text, playing: m.playing ?? '', open_support: m.support === true }));
    else add('user', personText(m, req.messages));
  }
  if (req.task === 'notes') add('user', ASK_FOR_NOTES);
  return turns;
}

const DANGER: readonly Danger[] = ['self', 'medical', 'abuse', 'others', 'any'];
const isText = (v: unknown): v is string => typeof v === 'string';

/** The page's request, read field by field. Nothing here limits how long a message or a conversation is. */
export function readRequest(body: unknown): { req?: GuideRequest; problem?: string } {
  const b = body as Partial<GuideRequest> | null;
  if (!b || typeof b !== 'object' || !Array.isArray(b.messages) || !Array.isArray(b.notes)) return { problem: 'the request has no messages or no notes' };
  if (b.task !== 'reply' && b.task !== 'notes') return { problem: 'the request doesn’t say what it asks for' };
  const messages: Message[] = [];
  for (const m of b.messages as (Partial<Message> | null)[]) {
    if (!m || (m.who !== 'person' && m.who !== 'guide')) return { problem: 'a message has no author' };
    if (!isText(m.text) || !m.text.trim()) return { problem: 'a message is empty' };
    if (m.who === 'person' && m.again !== undefined && !messages[m.again]?.playing) return { problem: 'another try has no line to go back to' };
    messages.push({
      who: m.who,
      text: m.text,
      ...(m.who === 'guide' && isText(m.playing) && m.playing ? { playing: m.playing } : {}),
      ...(m.who === 'guide' && m.support === true ? { support: true } : {}),
      ...(m.who === 'guide' && DANGER.includes(m.danger as Danger) ? { danger: m.danger } : {}),
      ...(m.who === 'guide' && m.greeting === true && !messages.length ? { greeting: true } : {}),
      ...(m.who === 'guide' && m.prepared === true ? { prepared: true } : {}),
      ...(m.who === 'person' && m.stopped === true ? { stopped: true } : {}),
      ...(m.who === 'person' && m.again !== undefined ? { again: m.again } : {}),
      ...(m.who === 'person' && m.blocked === true ? { blocked: true } : {}),
    });
  }
  if (messages[messages[0]?.greeting ? 1 : 0]?.who !== 'person') return { problem: 'the conversation doesn’t start with the person' };
  if (b.task === 'reply' && messages.at(-1)!.who !== 'person') return { problem: 'the last message is not the person’s' };
  const notes: Note[] = [];
  for (const n of b.notes as (Partial<Note> | null)[]) {
    if (!n || !isText(n.text) || !isText(n.date) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date) || !isNoteKind(n.kind)) return { problem: 'a note is not complete' };
    notes.push({ date: n.date, kind: n.kind, text: n.text });
  }
  return { req: { task: b.task, messages, notes, ...(b.page === 'en' || b.page === 'tr' ? { page: b.page } : {}) } };
}

/** A reply's JSON as the page may show it, or undefined when it can't be used. */
export function readReply(task: GuideRequest['task'], text: string): Shown | undefined {
  let v: Record<string, unknown> | null;
  try {
    v = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return undefined;
  }
  if (!v || typeof v !== 'object') return undefined;
  if (task === 'notes') {
    if (!Array.isArray(v['notes'])) return undefined;
    const notes = (v['notes'] as (Partial<Suggestion> | null)[]).flatMap((n) => (n && isText(n.text) && n.text.trim() && isNoteKind(n.kind) ? [{ kind: n.kind, text: n.text.trim() }] : []));
    return { kind: 'notes', notes };
  }
  if (!isText(v['reply']) || !v['reply'].trim()) return undefined;
  return { kind: 'reply', text: v['reply'].trim(), playing: isText(v['playing']) ? v['playing'].trim() : '', support: v['open_support'] === true };
}

/** Spending one request: `before` reserves it in the ledger (or throws), `after` settles it. */
export interface Spend {
  before(request: ProviderRequest): string;
  after(key: string, reply: ProviderReply | undefined): void;
}

/** For made-up replies, which cost nothing. */
export const FREE: Spend = { before: () => '', after: () => undefined };

export interface Outcome {
  shown: Shown;
  /** For the relay's counters and the test script: never sent to the page. */
  reply?: ProviderReply;
  error?: ProviderError;
}

/** Sends one request within the approval's limits. `refused`: the budget allowed no more, and nothing was sent. */
export async function sendOne(request: ProviderRequest, deps: { provider: Provider; spend: Spend }): Promise<{ reply?: ProviderReply; error?: ProviderError; refused?: true }> {
  let key: string;
  try {
    key = deps.spend.before(request);
  } catch {
    return { refused: true };
  }
  let reply: ProviderReply;
  try {
    reply = await deps.provider.generate(request);
  } catch (e) {
    deps.spend.after(key, undefined);
    return { error: e instanceof ProviderError ? e : new ProviderError('failure', 'the request failed') };
  }
  deps.spend.after(key, reply);
  if (reply.finish && SAFETY_FINISH.includes(reply.finish)) return { reply, error: new ProviderError('blocked', `the reply was cut off (finish: ${reply.finish})`) };
  return { reply };
}

/**
 * One answer from the Guide. The person's words are used for this request only: nothing here keeps or logs them.
 * `after` is what follows the conversation when a reply is written again (guide-check.ts).
 */
export async function answer(req: GuideRequest, deps: { provider: Provider; instruction: Instruction; spend: Spend; today: string }, after: readonly { who: 'user' | 'model'; text: string }[] = []): Promise<Outcome> {
  const request: ProviderRequest = {
    step: 'guide',
    system: systemFor(deps.instruction, req.notes, deps.today, req.page),
    user: '',
    schema: req.task === 'notes' ? NOTES_SCHEMA : REPLY_SCHEMA,
    turns: [...turnsFor(req), ...after],
  };
  const { reply, error, refused } = await sendOne(request, deps);
  if (refused) return { shown: { kind: 'none', why: 'refused' } };
  if (error) return { shown: { kind: 'none', why: error.kind === 'blocked' ? 'blocked' : 'failure' }, reply, error };
  return { shown: readReply(req.task, reply!.text) ?? { kind: 'none', why: 'failure' }, reply };
}
