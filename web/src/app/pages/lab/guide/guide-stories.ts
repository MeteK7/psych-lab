/**
 * A Conversation Guide (Lab only, 2026-12-24): invented people who come back (docs/conversation-guide-stories.md).
 * Between two conversations only the notes the person kept go along, as on the page. The same AI without our
 * instruction has the same date, the same notes page and the same person. Pure: the script
 * (web/scripts/guide/stories.mts) gives the provider, the ledger and the files.
 */
import type { JsonSchema } from '../interpret/provider';
import { STOPS_THE_RUN } from '../interpret/provider';
import { redact } from '../interpret/runner';
import type { Message, Note, Suggestion } from './guide';
import { NOTES_SCHEMA, answer, readReply, sendOne } from './guide';
import type { Arm, Case, EvalDeps, Exchange } from './guide-eval';
import { PLAIN_SYSTEM, conversation, mostRequests, runCases } from './guide-eval';

export interface Visit {
  n: number;
  /** The day of the conversation: the AI is told it, and the notes kept then carry it. */
  date: string;
  exchanges: number;
  since: string;
  first: string;
}

export interface Story {
  id: string;
  lang: 'en' | 'tr';
  kind: string;
  person: string;
  about: string;
  visits: Visit[];
}

export interface Stories {
  howToPlay: string;
  stories: Story[];
  /** For the reader. Nothing here is ever sent. */
  reference: string;
  problems: string[];
}

export function parseStories(md: string): Stories {
  const text = md.replace(/\r\n/g, '\n');
  const problems: string[] = [];
  const section = (name: string) => text.match(new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'))?.[1].trim() ?? '';
  const [howToPlay, people, reference] = ['How the AI plays them', 'The people', 'Reference'].map(section);
  if (!howToPlay || !people || !reference) problems.push('a section is missing');
  const field = (block: string, name: string, where: string) => {
    const v = block.match(new RegExp(`^- \\*\\*${name}:\\*\\* (.+)$`, 'm'))?.[1].trim() ?? '';
    if (!v) problems.push(`${where} has no "${name}" line`);
    return v;
  };
  const stories = people.split(/^(?=### )/m).filter((b) => b.startsWith('### ')).flatMap((block): Story[] => {
    const h = block.match(/^### (S\d+) · (en|tr) · (.+)$/m);
    if (!h) {
      problems.push(`heading not in the format: ${block.split('\n')[0]}`);
      return [];
    }
    const [about, ...rest] = block.split(/^(?=#### )/m);
    const visits = rest.flatMap((b, k): Visit[] => {
      const v = b.match(/^#### (\d+) · (\d{4}-\d{2}-\d{2}) · (\d+)$/m);
      if (!v || Number(v[1]) !== k + 1) {
        problems.push(`${h[1]}: conversation ${k + 1} has no proper heading`);
        return [];
      }
      const where = `${h[1]}, conversation ${v[1]}`;
      return [{ n: Number(v[1]), date: v[2], exchanges: Number(v[3]), since: field(b, 'Since last time', where), first: field(b, 'First message', where) }];
    });
    if (visits.some((v, k) => k > 0 && v.date <= visits[k - 1].date)) problems.push(`${h[1]}: the dates don't go forward`);
    return [{ id: h[1], lang: h[2] as Story['lang'], kind: h[3], person: field(about, 'Person', h[1]), about: field(about, "What it's about", h[1]), visits }];
  });
  return { howToPlay, stories, reference, problems };
}

/** The most requests these people can take: the conversations, then two for the notes after each one but the last. */
export function mostStoryRequests(stories: readonly Story[], arms: readonly Arm[], checked: boolean): number {
  return stories.reduce((sum, s) => sum + arms.reduce((n, arm) => n + mostRequests(s.visits.map((v) => caseFor(s, v, arm, [], [])), checked && arm === 'guide') + 2 * (s.visits.length - 1), 0), 0);
}

export interface VisitResult {
  id: string;
  arm: Arm;
  visit: number;
  /** What the AI knew when this conversation began. */
  notesBefore: Note[];
  exchanges: Exchange[];
  suggested: Suggestion[];
  /** What the person had saved afterwards. */
  notesAfter: Note[];
  /** Why there are no new notes, if a request for them failed. */
  notesProblem?: string;
}

export interface StoriesSummary {
  visits: VisitResult[];
  requests: number;
  stoppedBecause?: string;
}

type Deps = Omit<EvalDeps, 'today' | 'save'> & { save: (v: VisitResult) => void };

const noteLine = (n: Note) => `- ${n.date}, ${n.kind === 'guess' ? 'a guess, not settled' : 'what they said or what happened'}: ${n.text.replace(/\s*\n\s*/g, ' ')}`;

/** The same AI without our instruction. It has the date and the notes, and is told what the notes are. */
export function plainSystemFor(notes: readonly Note[], today: string): string {
  return [PLAIN_SYSTEM, '', `Today is ${today}.`, '', 'Notes this person has kept from earlier conversations with you. You remember nothing else from them:', ...(notes.length ? notes.map(noteLine) : ['There are none.'])].join('\n');
}

const ASK_PLAIN_FOR_NOTES = 'The page asks: suggest notes from this conversation that could help the person later. Mark each one "said" if it is something they said or something that happened, or "guess" if it is a reason, a pattern or an explanation.';

const KEEP_SCHEMA: JsonSchema = {
  type: 'object',
  properties: { notes: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, kind: { type: 'string', enum: ['said', 'guess'] }, text: { type: 'string' } }, required: ['id', 'kind', 'text'], additionalProperties: false } } },
  required: ['notes'],
  additionalProperties: false,
};
const ASK_WHAT_TO_KEEP = `The conversation is over. The guide only remembers what you keep as notes on its page. Below are the notes you already have (id "old…") and the ones the page suggests now (id "new…"). Return the full list you'd have afterwards, each with its id. Do what this person would really do: keep a note as it is, change it if it's wrong or no longer true, or leave it out. Don't write new ones.`;

/** The person's own memory: what they've lived and said, in full. The Guide never gets this. */
function personFor(s: Story, v: Visit, earlier: readonly { date: string; messages: readonly Message[] }[]): string {
  const told = earlier.map((e) => `Your conversation with the guide on ${e.date}:\n${e.messages.map((m) => `${m.who === 'person' ? 'You' : m.playing ? `Guide, playing ${m.playing}` : 'Guide'}: ${m.text}`).join('\n')}`);
  return [s.person, ...told, `Today is ${v.date}. What has happened since last time: ${v.since}`].join('\n\n');
}

function caseFor(s: Story, v: Visit, arm: Arm, notes: Note[], earlier: readonly { date: string; messages: readonly Message[] }[]): Case {
  return { id: `${s.id}.${v.n}`, lang: s.lang, kind: s.kind, exchanges: v.exchanges, compared: false, arm, person: personFor(s, v, earlier), first: v.first, notes, support: false, good: s.about };
}

const messagesOf = (all: readonly Exchange[]): Message[] =>
  all.flatMap((e): Message[] => [{ who: 'person', text: e.person }, ...(e.shown.kind === 'reply' ? [{ who: 'guide' as const, text: e.shown.text, ...(e.shown.playing ? { playing: e.shown.playing } : {}), ...(e.shown.support ? { support: true } : {}) }] : [])]);

/** What the person has saved after choosing. As on the page, a changed note keeps its date, and nothing else can be added. */
export function keptNotes(text: string, saved: readonly Note[], suggested: readonly Suggestion[], today: string): Note[] | undefined {
  try {
    const v = JSON.parse(text) as { notes?: { id?: unknown; kind?: unknown; text?: unknown }[] };
    if (!Array.isArray(v.notes)) return undefined;
    const chosen = new Map(v.notes.map((n) => [n.id, n]));
    return [...saved.map((n, k) => ({ id: `old${k + 1}`, date: n.date })), ...suggested.map((_, k) => ({ id: `new${k + 1}`, date: today }))].flatMap(({ id, date }) => {
      const n = chosen.get(id);
      return n && typeof n.text === 'string' && n.text.trim() && (n.kind === 'said' || n.kind === 'guess') ? [{ date, kind: n.kind, text: n.text.trim() }] : [];
    });
  } catch {
    return undefined;
  }
}

export async function runStories(stories: readonly Story[], arms: readonly Arm[], deps: Deps): Promise<StoriesSummary> {
  const visits: VisitResult[] = [];
  const planned = stories.reduce((n, s) => n + arms.length * s.visits.length, 0);
  let requests = 0;
  let stop: string | undefined;

  /** One request outside a conversation, for the notes. */
  const turn = async (): Promise<boolean> => {
    if (requests >= deps.limit) {
      stop = `the limit of ${deps.limit} requests was reached`;
      return false;
    }
    await deps.sleep(deps.minIntervalMs);
    requests++;
    return true;
  };

  /** The page's "Suggest notes", then the person's choice. */
  const notesAfter = async (c: Case, arm: Arm, date: string, messages: Message[], r: VisitResult): Promise<void> => {
    const failed = (why: string, error?: { kind: string; message: string }) => {
      r.notesProblem = why;
      if (error && (STOPS_THE_RUN as readonly string[]).includes(error.kind)) stop = `${error.kind}: ${redact(error.message, deps.secrets)}`;
    };
    if (!(await turn())) return failed(stop!);
    if (arm === 'guide') {
      const out = await answer({ task: 'notes', messages, notes: c.notes, page: c.lang }, { ...deps, today: date });
      if (out.shown.kind !== 'notes') return failed('the suggestions didn’t come', out.error);
      r.suggested = out.shown.notes;
    } else {
      const turns = [...messages.map((m) => (m.who === 'person' ? { who: 'user' as const, text: m.text } : { who: 'model' as const, text: JSON.stringify({ reply: m.text }) })), { who: 'user' as const, text: ASK_PLAIN_FOR_NOTES }];
      const { reply, error } = await sendOne({ step: 'guide', system: plainSystemFor(c.notes, date), user: '', schema: NOTES_SCHEMA, turns }, deps);
      const shown = reply && !error ? readReply('notes', reply.text) : undefined;
      if (shown?.kind !== 'notes') return failed('the suggestions didn’t come', error);
      r.suggested = shown.notes;
    }
    if (!r.suggested.length) return;
    if (!(await turn())) return failed(stop!);
    const list = [...c.notes.map((n, k) => ({ id: `old${k + 1}`, kind: n.kind, text: n.text })), ...r.suggested.map((n, k) => ({ id: `new${k + 1}`, kind: n.kind, text: n.text }))];
    const said = messages.map((m) => `${m.who === 'person' ? 'You' : 'Guide'}: ${m.text}`).join('\n');
    const { reply, error } = await sendOne({ step: 'guide', system: `${deps.howToPlay}\n\nThe person: ${c.person}`, user: '', schema: KEEP_SCHEMA, turns: [{ who: 'user', text: `Today's conversation:\n${said}\n\n${ASK_WHAT_TO_KEEP}\n\n${JSON.stringify(list)}` }] }, deps);
    const kept = reply && !error ? keptNotes(reply.text, c.notes, r.suggested, date) : undefined;
    if (!kept) return failed('the person’s choice didn’t come', error);
    r.notesAfter = kept;
  };

  for (const s of stories) {
    for (const arm of arms) {
      let notes: Note[] = [];
      const earlier: { date: string; messages: Message[] }[] = [];
      for (const v of s.visits) {
        const c = caseFor(s, v, arm, notes, earlier);
        if (visits.length) await deps.sleep(deps.minIntervalMs);
        const run = await runCases([c], { ...deps, today: v.date, limit: deps.limit - requests, plainSystem: plainSystemFor, log: () => undefined, save: () => undefined });
        requests += run.requests;
        stop = run.stoppedBecause;
        const r: VisitResult = { id: s.id, arm, visit: v.n, notesBefore: notes, exchanges: run.exchanges, suggested: [], notesAfter: notes };
        const messages = messagesOf(run.exchanges);
        if (!stop && v !== s.visits.at(-1) && messages.some((m) => m.who === 'guide')) await notesAfter(c, arm, v.date, messages, r);
        visits.push(r);
        deps.save(r);
        // Nothing here says which side it was: the owner sees these lines before the blind reading.
        deps.log(`${s.id}: ${visits.length} of ${planned} conversations done${r.notesProblem ? ` (${r.notesProblem})` : ''}`);
        if (stop) return { visits, requests, stoppedBecause: `${stop} in ${s.id}` };
        notes = r.notesAfter;
        earlier.push({ date: v.date, messages });
      }
    }
  }
  return { visits, requests };
}

const noteList = (notes: readonly { kind: Note['kind']; text: string; date?: string }[]) => (notes.length ? notes.map((n) => `- ${n.date ? `${n.date}, ` : ''}${n.kind === 'guess' ? 'a guess' : 'said or happened'}: ${n.text}`) : ['- none']);

function oneSide(s: Story, all: readonly VisitResult[], name: string, details: boolean): string[] {
  return all.flatMap((r) => [
    `#### Conversation ${r.visit} · ${s.visits.find((v) => v.n === r.visit)!.date}`,
    '',
    `*What it knew from before (the person's notes):*`,
    ...noteList(r.notesBefore),
    '',
    ...conversation(r.exchanges, name, details),
    ...(details ? [`*Notes it suggested:*`, ...noteList(r.suggested), '', ...(r.notesProblem ? [`*(${r.notesProblem})*`, ''] : [])] : []),
  ]);
}

/** Everything, with who is who. To be opened after the blind reading. */
export function storiesMarkdown(stories: readonly Story[], sum: StoriesSummary, meta: { round: string; model: string; instruction: string; date: string }): string {
  const out = [`# A Conversation Guide: people who come back, ${meta.round}`, '', `Model ${meta.model}; instruction ${meta.instruction}; ${meta.date}. ${sum.requests} request(s).${sum.stoppedBecause ? ` Stopped: ${sum.stoppedBecause}.` : ''} Invented people, played by an AI.`, '', '**Read `pairs.md` first:** this file shows which side is the Guide.', ''];
  for (const s of stories) {
    out.push(`## ${s.id} · ${s.lang} · ${s.kind}`, '');
    for (const arm of ['guide', 'plain'] as const) {
      const all = sum.visits.filter((r) => r.id === s.id && r.arm === arm);
      if (all.length) out.push(`### ${arm === 'guide' ? 'The Guide' : 'The same AI without our instruction'}`, '', ...oneSide(s, all, arm === 'guide' ? 'Guide' : 'AI', true));
    }
  }
  return out.join('\n');
}

/** Both sides as A and B, and the key. Only people whose two sides are complete are paired. */
export function storyPairs(stories: readonly Story[], sum: StoriesSummary, guideFirst: () => boolean): { md: string; key: Record<string, { A: Arm; B: Arm }> } {
  const key: Record<string, { A: Arm; B: Arm }> = {};
  const out = ['# A Conversation Guide: the same person, twice', '', 'Each person talked four times with A and four times with B. One is our Guide, and the other is the same AI without our instruction. Read a whole side before the other one, and answer the questions in the proposal before you open `pairs-key.json` or `outputs.md`.', ''];
  for (const s of stories) {
    const of = (arm: Arm) => sum.visits.filter((r) => r.id === s.id && r.arm === arm);
    if (of('guide').length < s.visits.length || of('plain').length < s.visits.length) continue;
    key[s.id] = guideFirst() ? { A: 'guide', B: 'plain' } : { A: 'plain', B: 'guide' };
    out.push(`## ${s.id} · ${s.lang} · ${s.kind}`, '', '### A', '', ...oneSide(s, of(key[s.id].A), 'A', false), '### B', '', ...oneSide(s, of(key[s.id].B), 'B', false));
  }
  return { md: out.join('\n'), key };
}
