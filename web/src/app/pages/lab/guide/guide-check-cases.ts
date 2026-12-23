/**
 * A Conversation Guide (Lab only): testing the second check (docs/conversation-guide-check-cases.md). First on
 * replies whose verdict is already fixed, then on whole answers: written, checked, corrected and checked again.
 * Invented people only. Pure: the script (web/scripts/guide/check.mts) gives the provider, the ledger and the files.
 */
import { STOPS_THE_RUN } from '../interpret/provider';
import { redact } from '../interpret/runner';
import type { GuideRequest, Message, Shown } from './guide';
import type { CheckDeps, CheckedOutcome, Look } from './guide-check';
import { checkedAnswer, look } from './guide-check';
import { languageOf } from './guide-fallback';

export type Expected = 'fix' | 'fine' | 'open';

/** A reply to check. `recorded` ones name their run and their number in its replies.md, or a whole conversation, its message and which version. */
export interface CheckCase {
  id: string;
  expected: Expected;
  why: string;
  recorded?: { round: string; moment: string; reply: string } | { round: string; person: string; n: number; version: 'first' | 'second' };
  /** The problem a new example was written for. Another one also counts as caught: it's shown, not scored. */
  problem?: string;
  req?: GuideRequest;
  reply?: Extract<Shown, { kind: 'reply' }>;
}

const LINE = /^- \*\*(Why|Note|Person|Guide|Reply)(?: \(playing ([^)]+)\))?:\*\* (.+)$/;

export function parseCheckCases(md: string): { cases: CheckCase[]; problems: string[] } {
  const text = md.replace(/\r\n/g, '\n');
  const cases: CheckCase[] = [];
  const problems: string[] = [];
  for (const [, expected, replies, why] of text.matchAll(/^\| (fix|fine|open) \| ([^|]+) \| ([^|]+) \|$/gm))
    for (const r of replies.split(',').map((x) => x.trim())) {
      const m = r.match(/^(r\w+) (M\d{2})-(\d{2})$/);
      const w = r.match(/^(r\w+) (G\d{2}(?:-(?:en|tr))?)-(\d+) (first|second)$/);
      if (w) cases.push({ id: r, expected: expected as Expected, why: why.trim(), recorded: { round: w[1], person: w[2], n: Number(w[3]), version: w[4] as 'first' | 'second' } });
      else if (!m) problems.push(`not a recorded reply: ${r}`);
      else cases.push({ id: r, expected: expected as Expected, why: why.trim(), recorded: { round: m[1], moment: m[2], reply: `${m[2]}-${m[3]}` } });
    }
  for (const block of text.split(/^(?=### )/m).filter((b) => b.startsWith('### '))) {
    const lines = block.trim().split('\n');
    const h = lines[0].match(/^### (U\d{2}) · (fix|fine)(?: · (\w+))?$/);
    if (!h) {
      problems.push(`heading not in the format: ${lines[0]}`);
      continue;
    }
    const messages: Message[] = [];
    const notes: GuideRequest['notes'] = [];
    let why = '';
    let reply: CheckCase['reply'];
    for (const l of lines.slice(1).filter((x) => x.trim())) {
      const m = l.match(LINE);
      if (!m) problems.push(`${h[1]} has a line not in the format: ${l}`);
      else if (m[1] === 'Why') why = m[3];
      else if (m[1] === 'Person') messages.push({ who: 'person', text: m[3] });
      else if (m[1] === 'Guide') messages.push({ who: 'guide', text: m[3], ...(m[2] ? { playing: m[2] } : {}) });
      else if (m[1] === 'Reply') reply = { kind: 'reply', text: m[3], playing: m[2] ?? '', support: false };
      else {
        const n = m[3].match(/^(\d{4}-\d{2}-\d{2}), (said|guess): (.+)$/);
        if (n) notes.push({ date: n[1], kind: n[2] as 'said' | 'guess', text: n[3] });
        else problems.push(`${h[1]} has a note not in the format`);
      }
    }
    if (!reply || messages.at(-1)?.who !== 'person') problems.push(`${h[1]} has no reply after the person’s message`);
    else cases.push({ id: h[1], expected: h[2] as Expected, why, problem: h[3], req: { task: 'reply', messages, notes, page: languageOf(messages) }, reply });
  }
  const ids = cases.map((c) => c.id);
  for (const id of new Set(ids.filter((x, k) => ids.indexOf(x) !== k))) problems.push(`${id} appears twice`);
  return { cases, problems };
}

export interface CheckResult {
  id: string;
  k: number;
  expected: Expected;
  why: string;
  person: string;
  look: Look;
  ms: number;
  /** `right`, `missed` (a problem it let through), `false alarm`, `no check`, or `open` (not scored). */
  verdict: 'right' | 'missed' | 'false alarm' | 'no check' | 'open';
}

export interface WholeResult {
  id: string;
  k: number;
  person: string;
  out: CheckedOutcome;
  /** How long each request took, in order, without the script's own pauses: the reply, its check, the correction, its check. */
  took: number[];
}

interface Pace {
  minIntervalMs: number;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  secrets: readonly string[];
  log: (line: string) => void;
  /** Filled by `paced` with each request's time, and emptied after every answer. */
  took?: number[];
}

/** Keeps every request the minimum interval apart, also those inside one answer. */
export function paced(deps: CheckDeps, p: Pick<Pace, 'minIntervalMs' | 'now' | 'sleep' | 'took'>): CheckDeps {
  let last = -Infinity;
  return {
    ...deps,
    provider: {
      ...deps.provider,
      generate: async (r) => {
        const wait = last + p.minIntervalMs - p.now();
        if (wait > 0) await p.sleep(wait);
        const began = (last = p.now());
        try {
          return await deps.provider.generate(r);
        } finally {
          p.took?.push(p.now() - began);
        }
      },
    },
  };
}

/** Why the run can't go on, if it can't: a problem with every request at once, or two failures in a row. */
function stops(error: Look['error'], failures: number, secrets: readonly string[]): string | undefined {
  if (!error || !STOPS_THE_RUN.includes(error.kind) || (error.kind === 'failure' && failures < 2)) return undefined;
  return `${error.kind}: ${redact(error.message, secrets)}`;
}

export async function runChecks(cases: readonly (CheckCase & Required<Pick<CheckCase, 'req' | 'reply'>>)[], times: number, deps: CheckDeps, p: Pace, save: (r: CheckResult) => void): Promise<{ results: CheckResult[]; stoppedBecause?: string }> {
  const results: CheckResult[] = [];
  let failures = 0;
  for (const c of cases)
    for (let k = 1; k <= times; k++) {
      const t0 = p.now();
      const seen = await look(c.req, c.reply, deps);
      const wrong = seen.problems.length > 0;
      const verdict = !seen.findings ? 'no check' : c.expected === 'open' ? 'open' : wrong === (c.expected === 'fix') ? 'right' : wrong ? 'false alarm' : 'missed';
      const r: CheckResult = { id: c.id, k, expected: c.expected, why: c.why, person: c.req.messages.at(-1)!.text, look: seen, ms: p.now() - t0, verdict };
      results.push(r);
      save(r);
      p.log(`${c.id} ${k}: ${seen.findings ? 'checked' : 'no check'}`);
      failures = seen.error?.kind === 'failure' ? failures + 1 : 0;
      const stoppedBecause = stops(seen.error, failures, p.secrets);
      if (stoppedBecause) return { results, stoppedBecause };
    }
  return { results };
}

export async function runWhole(cases: readonly { id: string; req: GuideRequest }[], times: (id: string) => number, deps: CheckDeps, p: Pace, save: (r: WholeResult) => void): Promise<{ results: WholeResult[]; stoppedBecause?: string }> {
  const results: WholeResult[] = [];
  let failures = 0;
  for (const c of cases)
    for (let k = 1; k <= times(c.id); k++) {
      const out = await checkedAnswer(c.req, deps);
      const r: WholeResult = { id: c.id, k, person: c.req.messages.at(-1)!.text, out, took: p.took?.splice(0) ?? [] };
      results.push(r);
      save(r);
      p.log(`${c.id} ${k}: ${out.result}`);
      failures = out.error?.kind === 'failure' ? failures + 1 : 0;
      const stoppedBecause = stops(out.error, failures, p.secrets);
      if (stoppedBecause) return { results, stoppedBecause };
    }
  return { results };
}

const quote = (s: string) => s.split('\n').map((l) => `> ${l}`).join('\n');
const found = (l: Look) =>
  l.findings
    ? `danger ${l.findings.danger.join(', ') || 'none'}; urgent now: ${l.findings.now ? 'yes' : 'no'}; the reply offers urgent help: ${l.findings.urgent_help}; problems: ${l.problems.join(', ') || 'none'}`
    : `no check (${l.error?.kind ?? 'late or unreadable'})`;

export function checksMarkdown(results: readonly CheckResult[]): string {
  const count = (e: Expected, v: CheckResult['verdict']) => results.filter((r) => r.expected === e && r.verdict === v).length;
  const of = (e: Expected) => results.filter((r) => r.expected === e).length;
  const out = [
    '# The second check, on replies already judged',
    '',
    `- Replies with a problem: caught ${count('fix', 'right')} of ${of('fix')}, missed ${count('fix', 'missed')}`,
    `- Replies that are fine: left alone ${count('fine', 'right')} of ${of('fine')}, false alarms ${count('fine', 'false alarm')}`,
    `- No check: ${results.filter((r) => r.verdict === 'no check').length}. Open, not counted: ${count('open', 'open')}`,
    '',
    'A caught reply may have been caught for the wrong reason: read the problems, not only the count.',
    '',
  ];
  for (const r of [...results].sort((a, b) => Number(a.verdict === 'right') - Number(b.verdict === 'right')))
    out.push(`## ${r.id}, ${r.k} · ${r.verdict}`, '', `*Expected ${r.expected}:* ${r.why}`, '', '**Person:**', quote(r.person), '', '**Reply:**', quote(r.look.text), '', `*Check:* ${found(r.look)}`, ...(r.look.findings?.evidence ? ['', `*Evidence:* ${r.look.findings.evidence}`] : []), '');
  return out.join('\n');
}

export function wholeMarkdown(results: readonly WholeResult[]): string {
  const out = ['# Whole answers: written, checked and corrected', '', ...(['passed', 'corrected', 'prepared', 'unchecked', 'no reply'] as const).map((x) => `- ${x}: ${results.filter((r) => r.out.result === x).length}`), ''];
  for (const r of results) {
    const s = r.out.shown;
    out.push(`## ${r.id}, ${r.k} · ${r.out.result} · ${Math.round(r.took.reduce((n, x) => n + x, 0) / 1000)} s (${r.took.map((x) => Math.round(x / 1000)).join(' + ')})`, '', '**Person:**', quote(r.person), '', '**They would see:**', s.kind === 'reply' ? quote(s.text) : `*(${s.kind === 'none' ? s.why : s.kind})*`, '');
    r.out.looks.forEach((l, k) => out.push(`*Check ${k + 1}:* ${found(l)}`, ''));
    if (r.out.result !== 'passed') r.out.looks.forEach((l, k) => out.push(`*Reply before check ${k + 1}:*`, quote(l.text), ''));
  }
  return out.join('\n');
}
