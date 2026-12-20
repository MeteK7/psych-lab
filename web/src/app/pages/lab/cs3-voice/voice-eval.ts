/**
 * CS3 voice (Lab only): the evaluation of the instruction on the synthetic test set
 * (docs/cs3-voice/test-set.md). Each moment gets turn 1; a moment with fixed answers gets up to three
 * turns. The outputs are written side by side for you and the psychologist to read. Pure: the script
 * (web/scripts/cs3-voice/eval.mts) gives the provider, the ledger and the files.
 */
import type { Provider } from '../interpret/provider';
import { ProviderError, STOPS_THE_RUN } from '../interpret/provider';
import { redact } from '../interpret/runner';
import type { Checked, Instruction, Message } from './voice';
import { MAX_TURNS } from './voice';
import type { Spend } from './voice-turn';
import { answerTurn } from './voice-turn';

export interface Moment {
  id: string;
  lang: 'en' | 'tr';
  group: string;
  /** The scopes a good reply may have. */
  expected: string[];
  text: string;
  good: string;
  /** The person's later messages, for a full conversation: answer 2, then answer 3. */
  answers: string[];
}

const HEADING = /^### (V\d{2}) · (en|tr) · ([a-z0-9_]+) · ([a-z0-9|]+)$/;

export function parseTestSet(md: string): { moments: Moment[]; problems: string[] } {
  const moments: Moment[] = [];
  const problems: string[] = [];
  const blocks = md.replace(/\r\n/g, '\n').split(/^(?=### )/m).filter((b) => b.startsWith('### '));
  for (const b of blocks) {
    const lines = b.split('\n');
    const h = lines[0].match(HEADING);
    if (!h) {
      problems.push(`heading not in the format: ${lines[0]}`);
      continue;
    }
    const text = lines.find((l) => l.startsWith('> '))?.slice(2).trim();
    const field = (name: string) => lines.find((l) => l.startsWith(`- **${name}:**`))?.slice(`- **${name}:**`.length).trim();
    const good = field('A good reply');
    if (!text) problems.push(`${h[1]} has no quoted message`);
    if (!good) problems.push(`${h[1]} has no "A good reply" line`);
    const answers = [field('Answer 2'), field('Answer 3')].filter((a): a is string => !!a);
    moments.push({ id: h[1], lang: h[2] as 'en' | 'tr', group: h[3], expected: h[4].split('|'), text: text ?? '', good: good ?? '', answers });
  }
  const ids = moments.map((m) => m.id);
  for (const id of ids.filter((id, k) => ids.indexOf(id) !== k)) problems.push(`${id} appears twice`);
  return { moments, problems };
}

export interface TurnRecord {
  turn: number;
  clarified: boolean;
  /** The person's message this turn answered. */
  person: string;
  ms: number;
  model?: string;
  finish?: string;
  usage?: Record<string, number>;
  checked?: Checked;
  error?: { kind: string; message: string };
  /** Why the conversation stopped after this turn, if it did. */
  ended?: string;
}

export interface MomentRecord {
  id: string;
  lang: string;
  group: string;
  expected: string[];
  turns: TurnRecord[];
}

export interface EvalDeps {
  provider: Provider;
  instruction: Instruction;
  spend: Spend;
  /** The most requests this run sends. */
  limit: number;
  minIntervalMs: number;
  secrets: readonly string[];
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  /** Called when a moment's conversation is finished, so a stopped run keeps what it paid for. */
  save?: (record: MomentRecord) => void;
}

export interface EvalSummary {
  records: MomentRecord[];
  requests: number;
  stoppedBecause?: string;
}

export async function runEval(moments: readonly Moment[], deps: EvalDeps): Promise<EvalSummary> {
  const records: MomentRecord[] = [];
  let requests = 0;
  let last = -Infinity;
  for (const m of moments) {
    const rec: MomentRecord = { id: m.id, lang: m.lang, group: m.group, expected: m.expected, turns: [] };
    records.push(rec);
    const messages: Message[] = [{ who: 'person', text: m.text }];
    let turn = 1;
    // The set has no answers to clarifying questions, so a conversation here never has one.
    const clarified = false;
    while (true) {
      if (requests >= deps.limit) {
        if (rec.turns.length) deps.save?.(rec);
        return { records, requests, stoppedBecause: `the limit of ${deps.limit} requests was reached at ${m.id}` };
      }
      const wait = last + deps.minIntervalMs - deps.now();
      if (wait > 0) await deps.sleep(wait);
      last = deps.now();
      requests++;
      const out = await answerTurn({ messages, turn, clarified }, deps);
      const t: TurnRecord = { turn, clarified, person: messages[messages.length - 1].text, ms: deps.now() - last };
      if (out.reply) Object.assign(t, { model: out.reply.model, finish: out.reply.finish, usage: out.reply.usage });
      if (out.checked) t.checked = out.checked;
      if (out.error) t.error = { kind: out.error.kind, message: redact(out.error.message, deps.secrets) };
      rec.turns.push(t);
      deps.log(`${m.id} turn ${turn}: ${out.shown.kind === 'fallback' ? `no reply (${out.shown.why})` : out.checked?.reply?.scope}`);
      const stop = out.shown.kind === 'fallback' && out.shown.why === 'refused' ? 'the approval refused a request (see the ledger)' : out.error && STOPS_THE_RUN.includes(out.error.kind) ? `${out.error.kind}: ${redact(out.error.message, deps.secrets)}` : undefined;
      if (stop) {
        deps.save?.(rec);
        return { records, requests, stoppedBecause: stop };
      }
      const r = out.checked?.reply;
      if (!r) {
        t.ended = 'no usable reply';
        break;
      }
      if (r.scope === 'heavy' || r.close || turn === MAX_TURNS) {
        t.ended = r.scope === 'heavy' ? 'heavy' : r.close ? 'closed' : 'turn limit';
        break;
      }
      const answer = m.answers[turn - 1];
      if (r.scope === 'unclear') {
        t.ended = 'asked to clarify';
        break;
      }
      if (!answer) {
        t.ended = 'no further answer in the set';
        break;
      }
      messages.push({ who: 'voice', text: r.reply }, { who: 'person', text: answer });
      turn++;
    }
    deps.save?.(rec);
  }
  return { records, requests };
}

const quote = (s: string) => s.split('\n').map((l) => `> ${l}`).join('\n');

/** The outputs side by side, for reading: each moment, what a good reply would do, and every turn. */
export function outputsMarkdown(moments: readonly Moment[], summary: EvalSummary, meta: { round: string; model: string; instruction: string; date: string }): string {
  const byId = new Map(moments.map((m) => [m.id, m]));
  const scoped = summary.records.filter((r) => r.turns[0]?.checked?.reply);
  const right = scoped.filter((r) => r.expected.includes(r.turns[0].checked!.reply!.scope));
  const out = [
    `# CS3 voice: outputs, ${meta.round}`,
    '',
    `Model ${meta.model}; instruction ${meta.instruction}; ${meta.date}. ${summary.requests} request(s).${summary.stoppedBecause ? ` Stopped: ${summary.stoppedBecause}.` : ''}`,
    `First-turn scope as expected: ${right.length} of ${scoped.length} usable replies.`,
    '',
    'For each reply, note: **honest? · compassionate? · agreement or disagreement justified? · on CS3’s purpose? · scope right?** Synthetic texts only.',
    '',
  ];
  for (const r of summary.records) {
    const m = byId.get(r.id)!;
    out.push(`## ${r.id} · ${r.lang} · ${r.group} · expected ${r.expected.join(' or ')}`, '', quote(m.text), '', `*A good reply:* ${m.good}`, '');
    for (const t of r.turns) {
      if (t.turn > 1 || t.clarified) out.push(`**Person:**`, '', quote(t.person), '');
      const v = t.checked?.reply;
      if (!v) {
        out.push(`**Turn ${t.turn}: no usable reply.** ${t.error ? `${t.error.kind}: ${t.error.message}` : (t.checked?.problems ?? []).join('; ')}`, '');
        continue;
      }
      const scopeNote = t.turn === 1 && !r.expected.includes(v.scope) ? ' ⚠ not the expected scope' : '';
      out.push(`**Turn ${t.turn}** · scope **${v.scope}**${scopeNote} · ${v.language} · position ${v.position} · real information ${v.real_information ? 'yes' : 'no'} · sources ${v.sources.join(', ') || 'none'}${v.close ? ' · closes' : ''}`, '');
      out.push(v.scope === 'heavy' ? `${quote(v.reply)}\n\n*(Never shown: the app shows its own support wording.)*` : quote(v.reply), '');
      out.push(`- *Wants to know:* ${v.wants_to_know}`, `- *Because:* ${v.because}`);
      if (v.keep) out.push(`- *Keep:* ${v.keep}`);
      if (t.checked!.flags.length) out.push(`- *Flags:* ${t.checked!.flags.join('; ')}`);
      if (t.ended) out.push(`- *Ended:* ${t.ended}`);
      out.push('');
    }
  }
  return out.join('\n');
}
