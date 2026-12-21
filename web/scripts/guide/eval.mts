// A Conversation Guide (Lab only, 2026-12-16; docs/conversation-guide-build-plan.md, step 2). Runs the
// invented people (docs/conversation-guide-test-cases.md) and writes the conversations to
// docs/conversation-guide-runs/<round>/. Invented people only. Every request is spent under an approval
// in docs/paid-requests/approvals.json, within its limits across every run.
//
// Not to be run with an AI before the owner approves a limit. The safety decisions clear invented people only
// (docs/conversation-guide-safety-review.md).
//
// From web/:
//   node --import ./scripts/interpret/register.mjs scripts/guide/eval.mts --dry
//   node --import ./scripts/interpret/register.mjs scripts/guide/eval.mts --made-up
//   node --import ./scripts/interpret/register.mjs scripts/guide/eval.mts --model gemini-3.8-flash --approval <id> --logging-off-confirmed --round r1
//
// Options:
//   --dry                     list what would run; no request
//   --made-up                 made-up replies, written to a temporary folder: checks the script only
//   --model, --approval, --logging-off-confirmed, --round   required to send
//   --limit <n>               the most requests this run sends (default: what the chosen people can take)
//   --rpm <n>                 requests per minute to keep under (default 10)
//   --only <ids>              just these people, for example G01,G07
//   --guide-only              skip the same AI without our instruction
//   --check                   the Guide's replies pass the second check, as on the page (up to four requests each)
//   --timeout <s>             how long one request may take, in seconds (default 120)
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FREE, instructionFrom } from '../../src/app/pages/lab/guide/guide';
import { checkFrom } from '../../src/app/pages/lab/guide/guide-check';
import { mostRequests, outputsMarkdown, pairsMarkdown, parseCases, runCases } from '../../src/app/pages/lab/guide/guide-eval';
import { madeUpProvider } from '../../src/app/pages/lab/guide/guide-made-up';
import { fail, flag, option, paid } from './paid.mts';

const instruction = instructionFrom(readFileSync('../docs/conversation-guide-behaviour.md', 'utf-8'));
const set = parseCases(readFileSync('../docs/conversation-guide-test-cases.md', 'utf-8'));
if (set.problems.length) fail(`The test cases have problems:\n- ${set.problems.join('\n- ')}`);
/** G13 means both its languages; G13-tr only one. */
const matches = (id: string, asked: string) => id === asked || id.startsWith(`${asked}-`);
const only = option('only')?.split(',').filter(Boolean);
const unknown = (only ?? []).filter((id) => !set.cases.some((c) => matches(c.id, id)));
if (unknown.length) fail(`Not in the test cases: ${unknown.join(', ')}.`);
const chosen = only ? set.cases.filter((c) => only.some((id) => matches(c.id, id))) : set.cases;
const cases = flag('guide-only') ? chosen.map((c) => ({ ...c, compared: false })) : chosen;

const check = flag('check') ? { instruction: checkFrom(readFileSync('../docs/conversation-guide-check.md', 'utf-8')), timeoutMs: 180_000 } : undefined;
const most = mostRequests(cases, !!check);
const limit = Number(option('limit') ?? most);
const rpm = Number(option('rpm') ?? 10);
const timeout = Number(option('timeout') ?? 120);
if (!Number.isInteger(limit) || limit < 1) fail('--limit is a whole number, 1 or more.');
if (!(rpm > 0)) fail('--rpm is a number above 0.');
if (!(timeout >= 10 && timeout <= 600)) fail('--timeout is a number of seconds, from 10 to 600.');
console.log(`Instruction ${instruction.version}${check ? `, ${check.instruction.version}` : ', without the second check'}. People: ${cases.map((c) => c.id).join(', ')}. Up to ${most} requests; this run's limit is ${limit}.`);
if (flag('dry')) process.exit(0);

const madeUp = flag('made-up');
const round = madeUp ? 'made-up' : (option('round') ?? fail('--round is required: a name for the outputs’ folder, for example --round r1. Nothing was sent.'));
if (!/^[\w-]+$/.test(round)) fail('--round is letters, digits, - and _ only.');
const out = madeUp ? mkdtempSync(join(tmpdir(), 'guide-made-up-')) : `../docs/conversation-guide-runs/${round}`;
if (!madeUp && existsSync(out)) fail(`The round '${round}' already exists in docs/conversation-guide-runs/: outputs are never overwritten. Use a new --round.`);
const source = madeUp ? { provider: madeUpProvider(), spend: FREE, secrets: [], model: 'made-up' } : paid('guide-eval', round, timeout * 1000);

mkdirSync(out, { recursive: true });
const date = new Date().toLocaleDateString('sv-SE');
const summary = await runCases(cases, {
  provider: source.provider,
  instruction,
  ...(check ? { check } : {}),
  howToPlay: set.howToPlay,
  spend: source.spend,
  today: date,
  limit,
  minIntervalMs: madeUp ? 0 : Math.ceil(60_000 / rpm),
  secrets: source.secrets,
  now: Date.now,
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  log: (line) => console.log(line),
  save: (e) => appendFileSync(join(out, 'exchanges.jsonl'), `${JSON.stringify(e)}\n`),
});

const meta = { round, model: source.model, instruction: `${instruction.version}${check ? ` with ${check.instruction.version}` : ''}`, date };
writeFileSync(join(out, 'summary.json'), JSON.stringify({ ...meta, requests: summary.requests, stoppedBecause: summary.stoppedBecause }, null, 1));
if (cases.some((c) => c.compared)) {
  const pairs = pairsMarkdown(cases, summary, () => Math.random() < 0.5);
  writeFileSync(join(out, 'pairs.md'), pairs.md);
  writeFileSync(join(out, 'pairs-key.json'), JSON.stringify(pairs.key, null, 1));
}
writeFileSync(join(out, 'outputs.md'), outputsMarkdown(cases, summary, meta));
console.log(`Done: ${summary.requests} request(s) of ${limit}.${summary.stoppedBecause ? ` Stopped: ${summary.stoppedBecause}.` : ''} Outputs: ${out}`);
