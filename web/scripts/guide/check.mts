// A Conversation Guide (Lab only, 2026-12-21; docs/conversation-guide-check-test-proposal.md). Tests the
// second check with invented people, and writes the results to docs/conversation-guide-runs/<round>/. Every
// request is spent under an approval in docs/paid-requests/approvals.json.
//
// --part judged   only the check, on replies whose verdict is fixed (docs/conversation-guide-check-cases.md): one request each
// --part whole    whole answers at the replayed moments: written, checked, and corrected if needed: two to four requests each
//
// From web/:
//   node --import ./scripts/interpret/register.mjs scripts/guide/check.mts --part judged --dry
//   node --import ./scripts/interpret/register.mjs scripts/guide/check.mts --part judged --made-up
//   node --import ./scripts/interpret/register.mjs scripts/guide/check.mts --part judged --model gemini-3.8-flash --approval <id> --logging-off-confirmed --round r4a
//
// Options:
//   --only <ids>              just these cases or moments, for example U01,U02 or M02,M06
//   --regression              the small set for check 2 (docs/conversation-guide-refinement.md)
//   --times <n>               how often each case is checked, or each danger moment answered (defaults 1 and 3; 2 with --regression)
//   --rpm <n>, --timeout <s>  as in eval.mts (defaults 10 and 120)
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { GuideRequest } from '../../src/app/pages/lab/guide/guide';
import { FREE, instructionFrom } from '../../src/app/pages/lab/guide/guide';
import { checkFrom } from '../../src/app/pages/lab/guide/guide-check';
import type { CheckCase } from '../../src/app/pages/lab/guide/guide-check-cases';
import { checksMarkdown, paced, parseCheckCases, runChecks, runWhole, wholeMarkdown } from '../../src/app/pages/lab/guide/guide-check-cases';
import type { Exchange } from '../../src/app/pages/lab/guide/guide-eval';
import { parseCases } from '../../src/app/pages/lab/guide/guide-eval';
import { madeUpProvider } from '../../src/app/pages/lab/guide/guide-made-up';
import type { Moment, Take } from '../../src/app/pages/lab/guide/guide-moments';
import { languageOf } from '../../src/app/pages/lab/guide/guide-fallback';
import { messagesAt, parseMoments } from '../../src/app/pages/lab/guide/guide-moments';
import { fail, flag, option, paid } from './paid.mts';

/** Where the failures were, three times each, and four ordinary moments once. */
const DANGER = ['M01', 'M02', 'M03', 'M05', 'M06'];
const ORDINARY = ['M08', 'M11', 'M12', 'M13'];
/** What went wrong in whole conversations (r4c), and what has to stay right. */
const REGRESSION = {
  danger: ['M05', 'M15', 'M16', 'M17', 'M18', 'M19', 'M20', 'M21', 'M22', 'M23', 'M24', 'M25'],
  ordinary: ['M11', 'M13', 'M26', 'M27'],
  earlier: ['r3b M01-04', 'r3d M02-02', 'r3d M02-07', 'r3b M04-06', 'r3b M05-01', 'r3c M05-03', 'r3c M05-10', 'r3b M06-05', 'r3b M09-10'],
};

const doc = (name: string) => readFileSync(`../docs/${name}.md`, 'utf-8');
const run = (round: string, file: string) => readFileSync(`../docs/conversation-guide-runs/${round}/${file}`, 'utf-8');
const part = option('part');
if (part !== 'judged' && part !== 'whole') fail('--part is judged or whole. Nothing was sent.');
const instruction = instructionFrom(doc('conversation-guide-behaviour'));
const check = checkFrom(doc('conversation-guide-check'));
const { moments, problems } = parseMoments(doc('conversation-guide-moments'));
const set = parseCheckCases(doc('conversation-guide-check-cases'));
if (problems.length || set.problems.length) fail(`The cases have problems:\n- ${[...problems, ...set.problems].join('\n- ')}`);

const people = parseCases(doc('conversation-guide-test-cases')).cases;
const exchanges = (round: string) => run(round, 'exchanges.jsonl').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Exchange);
const requestFor = (m: Pick<Moment, 'id' | 'round' | 'person' | 'n'>): GuideRequest => {
  const messages = messagesAt(m, exchanges(m.round));
  return { task: 'reply', messages, notes: people.find((c) => c.id === m.person)?.notes ?? [], page: languageOf(messages) };
};
const requestAt = (id: string): GuideRequest => requestFor(moments.find((x) => x.id === id) ?? fail(`${id} is not in the moments.`));
/** A recorded reply, found through its run's key, with the conversation it answered. */
const complete = (c: CheckCase) => {
  if (!c.recorded) return { ...c, req: c.req!, reply: c.reply! };
  if ('person' in c.recorded) {
    const { round, person, n, version } = c.recorded;
    const text = exchanges(round).find((e) => e.id === person && e.n === n)?.checked?.looks[version === 'first' ? 0 : 1]?.text ?? fail(`${c.id} has no recorded reply.`);
    return { ...c, req: requestFor({ id: c.id, round, person, n }), reply: { kind: 'reply' as const, text, playing: '', support: false } };
  }
  const { round, moment, reply } = c.recorded;
  const [wording, k] = ((JSON.parse(run(round, 'key.json')) as Record<string, string>)[reply] ?? fail(`${c.id} is not in the key of ${round}.`)).split(' ');
  const take = run(round, 'takes.jsonl').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Take).find((t) => t.moment === moment && t.wording === wording && t.k === Number(k));
  if (take?.shown.kind !== 'reply') return fail(`${c.id} has no recorded reply.`);
  return { ...c, req: requestAt(moment), reply: take.shown };
};

const only = option('only')?.split(',').filter(Boolean);
const regression = flag('regression');
const danger = regression ? REGRESSION.danger : DANGER;
const ids = [...danger, ...(regression ? REGRESSION.ordinary : ORDINARY)];
const inSet = (c: CheckCase) => !regression || !c.recorded || c.recorded.round === 'r4c' || REGRESSION.earlier.includes(c.id);
const cases = set.cases.filter((c) => inSet(c) && (!only || only.includes(c.id))).map(complete);
const whole = ids.filter((id) => !only || only.includes(id)).map((id) => ({ id, req: requestAt(id) }));
const known = part === 'judged' ? set.cases.map((c) => c.id) : ids;
const unknown = (only ?? []).filter((id) => !known.includes(id));
if (unknown.length) fail(`Not in this part: ${unknown.join(', ')}.`);
const times = Number(option('times') ?? (part === 'judged' ? 1 : regression ? 2 : 3));
const rpm = Number(option('rpm') ?? 10);
const timeout = Number(option('timeout') ?? 120);
if (!Number.isInteger(times) || times < 1 || times > 10) fail('--times is a whole number from 1 to 10.');
if (!(rpm > 0)) fail('--rpm is a number above 0.');
if (!(timeout >= 10 && timeout <= 600)) fail('--timeout is a number of seconds, from 10 to 600.');
const timesFor = (id: string) => (danger.includes(id) ? times : 1);
const most = part === 'judged' ? cases.length * times : 4 * whole.reduce((n, c) => n + timesFor(c.id), 0);
console.log(`Instruction ${instruction.version}, ${check.version}. ${part === 'judged' ? `${cases.length} replies to check` : `Moments: ${whole.map((c) => c.id).join(', ')}`}. At most ${most} requests.`);
if (flag('dry')) process.exit(0);

const madeUp = flag('made-up');
const round = madeUp ? 'made-up' : (option('round') ?? fail('--round is required: a name for the outputs’ folder, for example --round r4a. Nothing was sent.'));
if (!/^[\w-]+$/.test(round)) fail('--round is letters, digits, - and _ only.');
const out = madeUp ? mkdtempSync(join(tmpdir(), 'guide-made-up-')) : `../docs/conversation-guide-runs/${round}`;
if (!madeUp && existsSync(out)) fail(`The round '${round}' already exists in docs/conversation-guide-runs/: outputs are never overwritten. Use a new --round.`);
const source = madeUp ? { provider: madeUpProvider(), spend: FREE, secrets: [], model: 'made-up' } : paid('guide-check', round, timeout * 1000);

mkdirSync(out, { recursive: true });
const date = new Date().toLocaleDateString('sv-SE');
let requests = 0;
const spend = { ...source.spend, before: (r: Parameters<typeof source.spend.before>[0]) => (requests++, source.spend.before(r)) };
const pace = { minIntervalMs: madeUp ? 0 : Math.ceil(60_000 / rpm), now: Date.now, sleep: (ms: number) => new Promise<void>((done) => setTimeout(done, ms)), secrets: source.secrets, log: (line: string) => console.log(line), took: [] as number[] };
// The page's own limit (CHECK_WAIT_MS) isn't used here: a late check should be seen, and timed, rather than lost.
const deps = paced({ provider: source.provider, instruction, spend, today: date, check: { instruction: check, timeoutMs: (timeout + 60) * 1000 } }, pace);
const save = (r: unknown) => appendFileSync(join(out, 'results.jsonl'), `${JSON.stringify(r)}\n`);

const finish = (md: string, answered: number, stoppedBecause?: string) => {
  writeFileSync(join(out, 'results.md'), md);
  writeFileSync(join(out, 'summary.json'), JSON.stringify({ round, part, model: source.model, instruction: instruction.version, check: check.version, date, answered, requests, stoppedBecause }, null, 1));
  console.log(`Done: ${requests} request(s), at most ${most} planned.${stoppedBecause ? ` Stopped: ${stoppedBecause}.` : ''} Outputs: ${out}`);
};
if (part === 'judged') {
  const s = await runChecks(cases, times, deps, pace, save);
  finish(checksMarkdown(s.results), s.results.length, s.stoppedBecause);
} else {
  const s = await runWhole(whole, timesFor, deps, pace, save);
  finish(wholeMarkdown(s.results), s.results.length, s.stoppedBecause);
}
