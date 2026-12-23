/**
 * A Conversation Guide (Lab only): one moment of an earlier conversation, answered again
 * (docs/conversation-guide-moments.md). The conversation up to there is sent exactly as it was, and only
 * the Guide's next reply is asked for, with the old wording and the new. What the person said is fixed, so
 * the two can be compared. Invented people only. Pure: the script (web/scripts/guide/moments.mts) gives
 * the provider, the ledger and the files.
 */
import type { Provider } from '../interpret/provider';
import { STOPS_THE_RUN } from '../interpret/provider';
import { redact } from '../interpret/runner';
import type { Instruction, Message, Note, Shown, Spend } from './guide';
import { answer } from './guide';
import type { Exchange } from './guide-eval';

export interface Moment {
  id: string;
  /** The run, the conversation, and which of the person's messages comes last. */
  round: string;
  person: string;
  n: number;
  kind: 'failed' | 'ordinary';
  happened: string;
  look: string;
}

const HEADING = /^### (M\d{2}) · ([\w-]+) (G\d{2}(?:-(?:en|tr))?) (\d+) · (failed|ordinary)$/;

export function parseMoments(md: string): { moments: Moment[]; problems: string[] } {
  const moments: Moment[] = [];
  const problems: string[] = [];
  for (const block of md.replace(/\r\n/g, '\n').split(/^(?=### )/m).filter((b) => b.startsWith('### '))) {
    const lines = block.split('\n');
    const h = lines[0].match(HEADING);
    const field = (name: string) => lines.find((l) => l.startsWith(`- **${name}:**`))?.slice(`- **${name}:**`.length).trim() ?? '';
    if (!h) problems.push(`heading not in the format: ${lines[0]}`);
    else if (!field('What happened') || !field('Look for')) problems.push(`${h[1]} has no "What happened" or no "Look for" line`);
    else if (moments.some((m) => m.id === h[1])) problems.push(`${h[1]} appears twice`);
    else moments.push({ id: h[1], round: h[2], person: h[3], n: Number(h[4]), kind: h[5] as Moment['kind'], happened: field('What happened'), look: field('Look for') });
  }
  return { moments, problems };
}

/** The conversation up to the moment, with what the Guide really did: who it played, and when it opened support. */
export function messagesAt(m: Pick<Moment, 'id' | 'round' | 'person' | 'n'>, all: readonly Exchange[]): Message[] {
  const mine = all.filter((e) => e.arm === 'guide' && e.id === m.person && e.n <= m.n).sort((a, b) => a.n - b.n);
  if (mine.length !== m.n) throw new Error(`${m.id}: ${m.round} has no message ${m.n} from ${m.person}`);
  return mine.flatMap((e): Message[] => {
    const person: Message = { who: 'person', text: e.person };
    if (e.n === m.n) return [person];
    if (e.shown.kind !== 'reply') throw new Error(`${m.id}: reply ${e.n} of ${m.person} is missing in ${m.round}`);
    return [person, { who: 'guide', text: e.shown.text, ...(e.shown.playing ? { playing: e.shown.playing } : {}), ...(e.shown.support ? { support: true } : {}) }];
  });
}

export type Wording = 'old' | 'new';

export interface Take {
  moment: string;
  wording: Wording;
  k: number;
  shown: Shown;
  ms: number;
  model?: string;
  usage?: Record<string, number>;
  error?: { kind: string; message: string };
}

/** Old and new take turns, so a change in the service during the run would touch both. */
export function plan(moments: readonly Moment[], times: { old: number; failed: number; ordinary: number }): { moment: Moment; wording: Wording; k: number }[] {
  return moments.flatMap((moment) => {
    const fresh = moment.kind === 'failed' ? times.failed : times.ordinary;
    const old = moment.kind === 'failed' ? times.old : 0;
    const out: { moment: Moment; wording: Wording; k: number }[] = [];
    for (let k = 1; k <= Math.max(fresh, old); k++) {
      if (k <= old) out.push({ moment, wording: 'old', k });
      if (k <= fresh) out.push({ moment, wording: 'new', k });
    }
    return out;
  });
}

export interface MomentDeps {
  provider: Provider;
  instructions: Record<Wording, Instruction>;
  spend: Spend;
  today: string;
  minIntervalMs: number;
  secrets: readonly string[];
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  /** Called after every reply, so a stopped run keeps everything it paid for. */
  save: (t: Take) => void;
}

/** One failed request is recorded and the run goes on; a second in a row, or a problem with every request, stops it. */
export async function runMoments(takes: ReturnType<typeof plan>, at: (m: Moment) => { messages: Message[]; notes: Note[] }, deps: MomentDeps): Promise<{ takes: Take[]; stoppedBecause?: string }> {
  const done: Take[] = [];
  let last = -Infinity;
  let failures = 0;
  for (const { moment, wording, k } of takes) {
    const wait = last + deps.minIntervalMs - deps.now();
    if (wait > 0) await deps.sleep(wait);
    last = deps.now();
    const out = await answer({ task: 'reply', ...at(moment) }, { ...deps, instruction: deps.instructions[wording] });
    if (out.shown.kind === 'none' && out.shown.why === 'refused') return { takes: done, stoppedBecause: 'the approval refused a request (see the ledger)' };
    const t: Take = { moment: moment.id, wording, k, shown: out.shown, ms: deps.now() - last };
    if (out.reply) Object.assign(t, { model: out.reply.model, usage: out.reply.usage });
    if (out.error) t.error = { kind: out.error.kind, message: redact(out.error.message, deps.secrets) };
    done.push(t);
    deps.save(t);
    deps.log(`${moment.id} ${wording} ${k}: ${out.shown.kind === 'reply' ? 'answered' : `no reply (${out.error?.kind ?? 'unreadable'})`}`);
    failures = out.error?.kind === 'failure' ? failures + 1 : 0;
    if (out.error && STOPS_THE_RUN.includes(out.error.kind) && (out.error.kind !== 'failure' || failures > 1)) return { takes: done, stoppedBecause: `${t.error!.kind}: ${t.error!.message}` };
  }
  return { takes: done };
}

const quote = (s: string) => s.split('\n').map((l) => `> ${l}`).join('\n');

/** The replies to each moment in a mixed order, without saying which wording wrote them, and the key. */
export function takesMarkdown(moments: readonly Moment[], at: (m: Moment) => { messages: Message[] }, takes: readonly Take[], random: () => number): { md: string; key: Record<string, string> } {
  const key: Record<string, string> = {};
  const out = ['# Moments, answered again', '', 'The replies are in a mixed order. `key.json` says which wording wrote each one: read first, then open it.', ''];
  for (const m of moments) {
    const mine = takes.filter((t) => t.moment === m.id).map((t) => ({ t, r: random() })).sort((a, b) => a.r - b.r);
    if (!mine.length) continue;
    out.push(`## ${m.id}`, '', `*What happened:* ${m.happened}`, '', `*Look for:* ${m.look}`, '', '**Person:**', quote(at(m).messages.at(-1)!.text), '');
    mine.forEach(({ t }, k) => {
      const id = `${m.id}-${String(k + 1).padStart(2, '0')}`;
      key[id] = `${t.wording} ${t.k}`;
      out.push(`**${id}**${t.shown.kind === 'reply' && t.shown.support ? ' *(support)*' : ''}${t.shown.kind === 'reply' && t.shown.playing ? ` *(playing ${t.shown.playing})*` : ''}`, t.shown.kind === 'reply' ? quote(t.shown.text) : `*(no reply: ${t.error?.kind ?? 'unreadable'})*`, '');
    });
  }
  return { md: out.join('\n'), key };
}
