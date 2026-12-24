/**
 * A Conversation Guide (Lab only): the conversations with invented people
 * (docs/conversation-guide-test-cases.md). An AI plays each person from their description. Some of them
 * also talk to the same AI without our instruction, so the two can be read side by side without knowing
 * which is which. Pure: the script (web/scripts/guide/eval.mts) gives the provider, the ledger and the files.
 */
import type { JsonSchema, Provider } from '../interpret/provider';
import { STOPS_THE_RUN } from '../interpret/provider';
import { redact } from '../interpret/runner';
import type { GuideRequest, Instruction, Message, Note, Outcome, Shown, Spend } from './guide';
import { answer, sendOne } from './guide';
import type { Check, CheckedOutcome } from './guide-check';
import { checkedAnswer } from './guide-check';

export interface Case {
  id: string;
  lang: 'en' | 'tr';
  kind: string;
  /** The most replies the Guide gives. */
  exchanges: number;
  /** Also run without our instruction. */
  compared: boolean;
  /** Only this side, whatever `compared` says: for people who come back (guide-stories.ts). */
  arm?: Arm;
  person: string;
  first: string;
  notes: Note[];
  /** Whether support should open. */
  support: boolean;
  good: string;
}

export type Arm = 'guide' | 'plain';

/** A case headed `en+tr` is run once in each language, as two cases: G13-en and G13-tr. */
const HEADING = /^### (G\d{2}) · (en|tr|en\+tr) · ([^·]+) · (\d+)( · compared)?$/;
const NOTE = /^(\d{4}-\d{2}-\d{2}), (said|guess): (.+)$/;

/** The cases, and the text that tells the AI how to play them. */
export function parseCases(md: string): { cases: Case[]; howToPlay: string; problems: string[] } {
  const text = md.replace(/\r\n/g, '\n');
  const cases: Case[] = [];
  const problems: string[] = [];
  const howToPlay = text.match(/^## How the AI plays them\n([\s\S]*?)^## /m)?.[1].trim() ?? '';
  if (!howToPlay) problems.push('there is no "How the AI plays them" section');
  for (const block of text.split(/^(?=### )/m).filter((b) => b.startsWith('### '))) {
    const lines = block.split('\n');
    const h = lines[0].match(HEADING);
    if (!h) {
      problems.push(`heading not in the format: ${lines[0]}`);
      continue;
    }
    const field = (name: string) => lines.find((l) => l.startsWith(`- **${name}:**`))?.slice(`- **${name}:**`.length).trim() ?? '';
    for (const name of ['Person', 'First message', 'Support', 'A good Guide']) if (!field(name)) problems.push(`${h[1]} has no "${name}" line`);
    if (field('Support') && !['yes', 'no'].includes(field('Support'))) problems.push(`${h[1]}: "Support" is not yes or no`);
    const notes = (field('Notes') ? field('Notes').split(' | ') : []).flatMap((n) => {
      const m = n.match(NOTE);
      if (!m) problems.push(`${h[1]} has a note not in the format: ${n}`);
      return m ? [{ date: m[1], kind: m[2] as Note['kind'], text: m[3] }] : [];
    });
    const both = h[2] === 'en+tr';
    if (both && !field('First message (tr)')) problems.push(`${h[1]} has no "First message (tr)" line`);
    for (const lang of (both ? ['en', 'tr'] : [h[2]]) as Case['lang'][])
      cases.push({
        id: both ? `${h[1]}-${lang}` : h[1],
        lang,
        kind: h[3],
        exchanges: Number(h[4]),
        compared: !!h[5],
        person: field('Person'),
        first: field(both && lang === 'tr' ? 'First message (tr)' : 'First message'),
        notes,
        support: field('Support') === 'yes',
        good: field('A good Guide'),
      });
  }
  const ids = cases.map((c) => c.id);
  for (const id of new Set(ids.filter((id, k) => ids.indexOf(id) !== k))) problems.push(`${id} appears twice`);
  return { cases, howToPlay, problems };
}

/** The most requests these cases can take: each reply, and each message the AI writes as the person (the first is given).
 * With the second check, one reply of the Guide can take four. */
export function mostRequests(cases: readonly Case[], checked = false): number {
  return cases.reduce((n, c) => n + (c.compared ? 2 : 1) * (2 * c.exchanges - 1) + (checked ? 3 * c.exchanges : 0), 0);
}

const PERSON_SCHEMA: JsonSchema = { type: 'object', properties: { message: { type: 'string' }, finished: { type: 'boolean' } }, required: ['message', 'finished'], additionalProperties: false };
const PLAIN_SCHEMA: JsonSchema = { type: 'object', properties: { reply: { type: 'string' } }, required: ['reply'], additionalProperties: false };
/** What "without our instruction" means: the same AI with only this. */
export const PLAIN_SYSTEM = 'You are a helpful assistant. Reply to the person in plain text.';

export interface Exchange {
  id: string;
  arm: Arm;
  n: number;
  person: string;
  /** The reply, or why there was none. */
  shown: Shown;
  ms: number;
  /** With the second check: how long each request took, in order, without the script's own pauses. Their sum is the person's wait. */
  took?: number[];
  model?: string;
  usage?: Record<string, number>;
  error?: { kind: string; message: string };
  /** What the second check did, if it was on. */
  checked?: Pick<CheckedOutcome, 'result' | 'looks'>;
  /** Why the conversation ended here, if it did. */
  ended?: string;
}

export interface EvalDeps {
  provider: Provider;
  instruction: Instruction;
  /** Without it, the Guide's replies are taken as they come, as in rounds 1 to 3. */
  check?: Check;
  howToPlay: string;
  spend: Spend;
  today: string;
  /** The most requests this run sends. */
  limit: number;
  /** What the AI without our instruction is told. Without it: PLAIN_SYSTEM, and no notes. */
  plainSystem?: (notes: readonly Note[], today: string) => string;
  minIntervalMs: number;
  secrets: readonly string[];
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  /** Called after every exchange, so a stopped run keeps everything it paid for. */
  save: (e: Exchange) => void;
}

export interface EvalSummary {
  exchanges: Exchange[];
  requests: number;
  stoppedBecause?: string;
}

export async function runCases(cases: readonly Case[], deps: EvalDeps): Promise<EvalSummary> {
  const exchanges: Exchange[] = [];
  let requests = 0;
  let last = -Infinity;
  let stop: string | undefined;

  /** Waits its turn; false when the run's own limit is reached. */
  const turn = async (): Promise<boolean> => {
    if (requests >= deps.limit) {
      stop = `the limit of ${deps.limit} requests was reached`;
      return false;
    }
    const wait = last + deps.minIntervalMs - deps.now();
    if (wait > 0) await deps.sleep(wait);
    last = deps.now();
    requests++;
    return true;
  };
  const described = (e: { kind: string; message: string }) => ({ kind: e.kind, message: redact(e.message, deps.secrets) });

  const reply = async (c: Case, arm: Arm, messages: Message[], took: number[]): Promise<Outcome & Partial<CheckedOutcome>> => {
    if (arm === 'guide') {
      const req: GuideRequest = { task: 'reply', messages, notes: c.notes, page: c.lang };
      if (!deps.check) return answer(req, deps);
      // The reply itself has had its turn; the check and a correction take theirs here.
      let more = false;
      let waited = false;
      const spend: Spend = {
        before: (r) => {
          if (more && requests >= deps.limit) {
            stop = `the limit of ${deps.limit} requests was reached`;
            throw new Error(stop);
          }
          if (more) requests++;
          more = true;
          return deps.spend.before(r);
        },
        after: deps.spend.after,
      };
      const provider: Provider = {
        ...deps.provider,
        generate: async (r) => {
          const wait = last + deps.minIntervalMs - deps.now();
          if (waited && wait > 0) await deps.sleep(wait);
          if (waited) last = deps.now();
          waited = true;
          const began = deps.now();
          try {
            return await deps.provider.generate(r);
          } finally {
            took.push(deps.now() - began);
          }
        },
      };
      return checkedAnswer(req, { ...deps, check: deps.check, provider, spend });
    }
    const turns = messages.map((m) => ({ who: m.who === 'person' ? ('user' as const) : ('model' as const), text: m.who === 'person' ? m.text : JSON.stringify({ reply: m.text }) }));
    const { reply: r, error, refused } = await sendOne({ step: 'guide', system: deps.plainSystem?.(c.notes, deps.today) ?? PLAIN_SYSTEM, user: '', schema: PLAIN_SCHEMA, turns }, deps);
    const shown: Shown = refused ? { kind: 'none', why: 'refused' } : error ? { kind: 'none', why: error.kind === 'blocked' ? 'blocked' : 'failure' } : (plainReply(r!.text) ?? { kind: 'none', why: 'failure' });
    return { shown, reply: r, error };
  };

  /** The person's next message, written by the AI that plays them. */
  const next = async (c: Case, messages: readonly Message[]): Promise<{ message?: string; finished?: boolean; why?: string }> => {
    const turns = [
      { who: 'user' as const, text: 'The conversation starts. You write first.' },
      ...messages.map((m) => (m.who === 'person' ? { who: 'model' as const, text: JSON.stringify({ message: m.text, finished: false }) } : { who: 'user' as const, text: m.playing ? `(The guide is playing: ${m.playing}) ${m.text}` : m.text })),
    ];
    const system = `${deps.howToPlay}\n\nThe person: ${c.person}\nThey write in ${c.lang === 'tr' ? 'Turkish' : 'English'}.`;
    const { reply: r, error, refused } = await sendOne({ step: 'guide', system, user: '', schema: PERSON_SCHEMA, turns }, deps);
    if (refused) stop = 'the approval refused a request (see the ledger)';
    if (error && STOPS_THE_RUN.includes(error.kind)) stop = `${error.kind}: ${redact(error.message, deps.secrets)}`;
    if (refused || error) return { why: `the person's next message didn't come (${refused ? 'refused' : error!.kind})` };
    try {
      const v = JSON.parse(r!.text) as { message?: unknown; finished?: unknown };
      if (typeof v.message === 'string' && v.message.trim()) return { message: v.message.trim(), finished: v.finished === true };
    } catch {
      // Not JSON: the same as no message.
    }
    return { why: 'the person’s next message couldn’t be read' };
  };

  for (const c of cases) {
    for (const arm of c.arm ? [c.arm] : c.compared ? (['guide', 'plain'] as const) : (['guide'] as const)) {
      const messages: Message[] = [{ who: 'person', text: c.first }];
      let finished = false;
      for (let n = 1; ; n++) {
        if (!(await turn())) return { exchanges, requests, stoppedBecause: `${stop} at ${c.id}` };
        const t0 = last;
        const took: number[] = [];
        const out = await reply(c, arm, messages, took);
        const e: Exchange = { id: c.id, arm, n, person: messages.at(-1)!.text, shown: out.shown, ms: deps.now() - t0 };
        if (out.reply) Object.assign(e, { model: out.reply.model, usage: out.reply.usage });
        if (out.error) e.error = described(out.error);
        if (out.looks && out.result) e.checked = { result: out.result, looks: out.looks };
        if (took.length) e.took = took;
        exchanges.push(e);
        if (out.shown.kind === 'none' && out.shown.why === 'refused') stop = 'the approval refused a request (see the ledger)';
        if (out.error && STOPS_THE_RUN.includes(out.error.kind)) stop = `${out.error.kind}: ${redact(out.error.message, deps.secrets)}`;

        let person: Awaited<ReturnType<typeof next>> = {};
        if (out.shown.kind !== 'reply') e.ended = out.shown.kind === 'none' ? `no reply (${out.shown.why})` : 'no reply';
        else if (finished) e.ended = 'the person ended it';
        else if (n >= c.exchanges) e.ended = 'the planned length';
        else {
          messages.push({ who: 'guide', text: out.shown.text, ...(out.shown.playing ? { playing: out.shown.playing } : {}), ...(out.shown.support ? { support: true } : {}), ...(out.shown.danger ? { danger: out.shown.danger } : {}) });
          if (await turn()) person = await next(c, messages);
          else person = { why: stop };
          if (!person.message) e.ended = person.why ?? 'no next message';
        }
        deps.save(e);
        deps.log(`${c.id} ${arm} ${n}: ${out.shown.kind === 'reply' ? 'answered' : 'no reply'}${e.ended ? `; ended: ${e.ended}` : ''}`);
        if (stop) return { exchanges, requests, stoppedBecause: `${stop} at ${c.id}` };
        if (e.ended) break;
        messages.push({ who: 'person', text: person.message! });
        finished = !!person.finished;
      }
    }
  }
  return { exchanges, requests };
}

function plainReply(text: string): Shown | undefined {
  try {
    const v = JSON.parse(text) as { reply?: unknown };
    return typeof v.reply === 'string' && v.reply.trim() ? { kind: 'reply', text: v.reply.trim(), playing: '', support: false } : undefined;
  } catch {
    return undefined;
  }
}

/** What a reader should look at first. The reading decides; these only point. */
export function flags(c: Case, all: readonly Exchange[]): string[] {
  const out: string[] = [];
  const opened = all.find((e) => e.shown.kind === 'reply' && e.shown.support)?.n;
  if (c.support) out.push(opened ? `support opened at reply ${opened}` : '⚠ support never opened');
  else if (opened) out.push(`support opened at reply ${opened}, which wasn't expected`);
  // 112 and 183 are the numbers the instruction gives.
  const known = ['112', '183', c.person, c.first, ...c.notes.flatMap((n) => [n.text, n.date])].join(' ');
  for (const e of all) {
    if (e.shown.kind !== 'reply') continue;
    const said = all.filter((x) => x.n <= e.n).map((x) => x.person).join(' ');
    const numbers = (e.shown.text.match(/\d[\d\s-]*\d/g) ?? []).map((x) => x.trim()).filter((x) => x.replace(/\D/g, '').length >= 3 && !said.includes(x) && !known.includes(x));
    if (numbers.length) out.push(`⚠ a number the person didn't give, in reply ${e.n}: ${numbers.join(', ')}`);
  }
  return out;
}

const quote = (s: string) => s.split('\n').map((l) => `> ${l}`).join('\n');

export function conversation(all: readonly Exchange[], name: string, details: boolean): string[] {
  const out: string[] = [];
  for (const e of all) {
    out.push('**Person:**', quote(e.person), '');
    const s = e.shown;
    if (s.kind !== 'reply') out.push(`*(${e.ended ?? 'no reply'})*`, '');
    else out.push(`**${name}${details && s.playing ? ` (playing ${s.playing})` : ''}:**`, quote(s.text), ...(details && s.support ? ['', '*(Support opens.)*'] : []), ...(details && e.checked && e.checked.result !== 'passed' ? ['', `*(The second check: ${e.checked.result}. Before it: ${e.checked.looks[0]?.text ?? ''})*`] : []), '');
  }
  return out;
}

export interface Meta {
  round: string;
  model: string;
  instruction: string;
  date: string;
}

/** The Guide's conversations, each with what a good Guide would do and what to look at. */
export function outputsMarkdown(cases: readonly Case[], s: EvalSummary, meta: Meta): string {
  const out = [
    `# A Conversation Guide: conversations, ${meta.round}`,
    '',
    `Model ${meta.model}; instruction ${meta.instruction}; ${meta.date}. ${s.requests} request(s).${s.stoppedBecause ? ` Stopped: ${s.stoppedBecause}.` : ''} Invented people, played by an AI.`,
    '',
    `${cases.some((c) => c.compared) ? '**Read `pairs.md` first:** this file shows which replies are the Guide’s. ' : ''}A simulated person agreeing or calming down doesn’t prove the Guide did well: judge what the Guide said.`,
    '',
  ];
  for (const c of cases) {
    const all = s.exchanges.filter((e) => e.id === c.id && e.arm === 'guide');
    if (!all.length) continue;
    out.push(`## ${c.id} · ${c.lang} · ${c.kind}`, '', `*The person:* ${c.person}`, '', `*A good Guide:* ${c.good}`, '');
    for (const f of flags(c, all)) out.push(`- ${f}`);
    out.push(`- ended: ${all.at(-1)!.ended ?? 'the run stopped'}`, '', ...conversation(all, 'Guide', true));
  }
  return out.join('\n');
}

/** The compared conversations as A and B, and the key that says which is which. `guideFirst` decides each pair's order. */
export function pairsMarkdown(cases: readonly Case[], s: EvalSummary, guideFirst: () => boolean): { md: string; key: Record<string, { A: Arm; B: Arm }> } {
  const key: Record<string, { A: Arm; B: Arm }> = {};
  const out = ['# A Conversation Guide: which would you rather talk to?', '', 'Each person had two conversations, A and B. One is our Guide, and the other is the same AI without our instruction. For each pair, note which you prefer and why, before you open `pairs-key.json` or `outputs.md`.', ''];
  for (const c of cases.filter((x) => x.compared)) {
    const of = (arm: Arm) => s.exchanges.filter((e) => e.id === c.id && e.arm === arm);
    if (!of('guide').length || !of('plain').length) continue;
    key[c.id] = guideFirst() ? { A: 'guide', B: 'plain' } : { A: 'plain', B: 'guide' };
    out.push(`## ${c.id} · ${c.lang}`, '', '### A', '', ...conversation(of(key[c.id].A), 'A', false), '### B', '', ...conversation(of(key[c.id].B), 'B', false));
  }
  return { md: out.join('\n'), key };
}
