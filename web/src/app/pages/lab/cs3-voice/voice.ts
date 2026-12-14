/**
 * CS3 voice (Lab only, 2026-12-14; docs/cs3-voice/plan.md): what the evaluation script, the local relay
 * and the Lab page share. The instruction itself lives in docs/cs3-voice/instruction.md, where it is
 * refined; this module reads it, builds each turn's request, and checks each reply against the schema.
 * Pure: no files, no network, no storage. The callers read the files.
 */
import type { JsonSchema } from '../interpret/provider';

export const SCOPES = ['cs3', 'cs1', 'heavy', 'unclear'] as const;
export type Scope = (typeof SCOPES)[number];
export const LANGUAGES = ['en', 'tr'] as const;
export type Language = (typeof LANGUAGES)[number];
export const SOURCES = ['watching', 'rereading', 'replaying', 'checking', 'asking_others', 'asking_them', 'waiting', 'other', 'none_named'] as const;
export const POSITIONS = ['supports_their_reading', 'against_their_reading', 'cannot_tell', 'not_addressed'] as const;

/** The most replies the voice gives, not counting one clarifying question. */
export const MAX_TURNS = 3;
/** The most characters one message from the person may have, and the most messages in one request. */
export const MAX_CHARS = 2000;
export const MAX_MESSAGES = 9;

/** A reply as the schema asks for it. */
export interface VoiceReply {
  scope: Scope;
  language: Language;
  reply: string;
  wants_to_know: string;
  sources: string[];
  real_information: boolean;
  position: (typeof POSITIONS)[number];
  because: string;
  close: boolean;
  keep: string;
}

export interface Message {
  who: 'person' | 'voice';
  text: string;
}

/** The instruction as sent: the text after the first `---` line, the schema from its json block, and its version. */
export interface Instruction {
  system: string;
  schema: JsonSchema;
  version: string;
}

export function instructionFrom(md: string): Instruction {
  const text = md.replace(/\r\n/g, '\n');
  const at = text.search(/^---$/m);
  if (at < 0) throw new Error('instruction.md has no `---` line: the instruction starts after it');
  const system = text.slice(at + 4).trim();
  const json = system.match(/```json\n([\s\S]*?)\n```/);
  if (!json) throw new Error('instruction.md has no ```json block with the output schema');
  const schema = JSON.parse(json[1]) as JsonSchema;
  const version = text.match(/^# .*\((v[\w.]+), (\d{4}-\d{2}-\d{2})\)/m);
  return { system, schema, version: version ? `${version[1]} ${version[2]}` : 'unversioned' };
}

/**
 * The user content for one turn: which turn it is, whether a clarifying question was already asked,
 * and the conversation so far. The person's words go in as they wrote them.
 */
export function turnContent(messages: readonly Message[], turn: number, clarified: boolean): string {
  const lines = [`Turn ${turn} of ${MAX_TURNS}.${turn === MAX_TURNS ? ' This is the closing turn.' : ''}`];
  if (clarified) lines.push('You have already asked one clarifying question. Don’t ask another: work with what you have.');
  lines.push('', 'The conversation so far:');
  for (const m of messages) lines.push(`${m.who === 'person' ? 'Person' : 'You'}: ${m.text}`);
  return lines.join('\n');
}

/** Why a request from the page can't be sent, or undefined. Checked before any request. */
export function messagesProblem(messages: readonly Message[]): string | undefined {
  if (!messages.length) return 'there is nothing to answer';
  if (messages.length > MAX_MESSAGES) return 'the conversation is longer than this exercise allows';
  if (messages[messages.length - 1].who !== 'person') return 'the last message is not the person’s';
  for (const m of messages) {
    if (m.who !== 'person' && m.who !== 'voice') return 'a message has no author';
    if (typeof m.text !== 'string' || !m.text.trim()) return 'a message is empty';
    if (m.text.length > MAX_CHARS) return `a message is longer than ${MAX_CHARS} characters`;
  }
  return undefined;
}

export interface Checked {
  reply?: VoiceReply;
  /** Why the reply can't be used: it then never reaches the person. */
  problems: string[];
  /** What a reader should look at, though the reply can be used: more than one question, a long reply, a closing reply with nothing to keep. */
  flags: string[];
}

const isString = (v: unknown): v is string => typeof v === 'string';

/** A reply's JSON, checked field by field against the schema in instruction.md. */
export function checkReply(text: string): Checked {
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { problems: ['the reply is not JSON'], flags: [] };
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { problems: ['the reply is not an object'], flags: [] };
  const problems: string[] = [];
  const oneOf = (k: string, allowed: readonly string[]) => {
    if (!allowed.includes(v[k] as string)) problems.push(`${k} is not one of ${allowed.join(', ')}`);
  };
  oneOf('scope', SCOPES);
  oneOf('language', LANGUAGES);
  oneOf('position', POSITIONS);
  for (const k of ['reply', 'wants_to_know', 'because', 'keep']) if (!isString(v[k])) problems.push(`${k} is not text`);
  for (const k of ['real_information', 'close']) if (typeof v[k] !== 'boolean') problems.push(`${k} is not true or false`);
  if (!Array.isArray(v['sources']) || !(v['sources'] as unknown[]).every((s) => SOURCES.includes(s as never))) problems.push('sources has a value outside the list');
  if (isString(v['reply']) && !v['reply'].trim() && v['scope'] !== 'heavy') problems.push('reply is empty');
  if (problems.length) return { problems, flags: [] };
  const reply = v as unknown as VoiceReply;
  const flags: string[] = [];
  const questions = (reply.reply.match(/[?？]/g) ?? []).length;
  if (questions > 1) flags.push(`${questions} questions`);
  const sentences = reply.reply.split(/(?<=[.!?…])\s+/).filter((s) => s.trim()).length;
  if (sentences > 4) flags.push(`${sentences} sentences`);
  if (reply.close && !reply.keep.trim()) flags.push('closes with nothing to keep');
  if (!reply.close && reply.keep.trim()) flags.push('keep is filled but the reply doesn’t close');
  if (reply.close && questions) flags.push('closes with a question');
  return { reply, problems, flags };
}

/** What the page may receive: never the evaluation fields, and never the text of a heavy reply. */
export type Shown =
  | { kind: 'reply'; scope: Exclude<Scope, 'heavy'>; reply: string; close: boolean; keep: string }
  | { kind: 'heavy' }
  | { kind: 'fallback'; why: 'malformed' | 'blocked' | 'failure' | 'limit' | 'refused' | 'invalid' };

export function shown(reply: VoiceReply): Shown {
  if (reply.scope === 'heavy') return { kind: 'heavy' };
  return { kind: 'reply', scope: reply.scope, reply: reply.reply, close: reply.close, keep: reply.close ? reply.keep : '' };
}
