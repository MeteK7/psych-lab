// CS3 voice (Lab only, 2026-12-14; docs/cs3-voice/plan.md). Runs the synthetic test set
// (docs/cs3-voice/test-set.md) through the draft instruction (docs/cs3-voice/instruction.md) and writes
// the outputs side by side to docs/cs3-voice/runs/<round>/. Synthetic texts only. Every request is
// spent under an approval in docs/paid-requests/approvals.json, within its limits across every run.
//
// From web/, in a PowerShell window where GEMINI_API_KEY is set:
//   node --import ./scripts/interpret/register.mjs scripts/cs3-voice/eval.mts --dry --model gemini-3.8-flash --round r1
//   node --import ./scripts/interpret/register.mjs scripts/cs3-voice/eval.mts --model gemini-3.8-flash --approval <id> --round r1
//
// Options:
//   --model <id>        required; one of the checked models (lab/interpret/providers/gemini.ts)
//   --approval <id>     required to send: the approval the run is spent under
//   --round <name>      required: the outputs' folder; a round that exists is never overwritten
//   --limit <n>         the most requests this run sends (default 50)
//   --rpm <n>           requests per minute to keep under (default 5)
//   --only <ids>        just these moments, for example V01,V14
//   --timeout <s>       how long one request may take, in seconds (default 120)
//   --dry               list what would run; no key needed, no request
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { projectBudget, readApprovals } from '../../tools/paid/ledger-files';
import { textCost } from '../../tools/paid/ledger';
import { ProviderError } from '../../src/app/pages/lab/interpret/provider';
import { instructionFrom } from '../../src/app/pages/lab/cs3-voice/voice';
import { outputsMarkdown, parseTestSet, runEval } from '../../src/app/pages/lab/cs3-voice/voice-eval';
import { makeProvider } from '../interpret/providers/gemini.mts';

const DOCS = '../docs/cs3-voice/';
const option = (name: string) => {
  const k = process.argv.indexOf(`--${name}`);
  return k > 0 ? process.argv[k + 1] : undefined;
};
const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const model = option('model') ?? fail('--model is required, for example --model gemini-3.8-flash.');
const round = option('round') ?? fail('--round is required: a name for the outputs’ folder, for example --round r1.');
const limit = Number(option('limit') ?? 50);
const rpm = Number(option('rpm') ?? 5);
const timeout = Number(option('timeout') ?? 120);
const only = option('only')?.split(',').filter(Boolean);
if (!/^[\w-]+$/.test(round)) fail('--round is letters, digits, - and _ only.');
if (!Number.isInteger(limit) || limit < 1) fail('--limit is a whole number, 1 or more.');
if (!(rpm > 0)) fail('--rpm is a number above 0.');
if (!(timeout >= 10 && timeout <= 600)) fail('--timeout is a number of seconds, from 10 to 600.');

const instruction = instructionFrom(readFileSync(`${DOCS}instruction.md`, 'utf-8'));
const set = parseTestSet(readFileSync(`${DOCS}test-set.md`, 'utf-8'));
if (set.problems.length) fail(`The test set has problems:\n- ${set.problems.join('\n- ')}`);
const unknown = (only ?? []).filter((id) => !set.moments.some((m) => m.id === id));
if (unknown.length) fail(`Not in the test set: ${unknown.join(', ')}.`);
const take = only ? set.moments.filter((m) => only.includes(m.id)) : set.moments;
const OUT = `${DOCS}runs/${round}/`;

const most = take.reduce((n, m) => n + 1 + m.answers.length, 0);
console.log(`Instruction ${instruction.version}; model ${model}; limit ${limit} requests; ${rpm} per minute.`);
console.log(`Moments: ${take.map((m) => m.id).join(', ')} (${take.length}; up to ${most} requests with the full conversations).`);
if (existsSync(OUT)) fail(`The round '${round}' already exists in docs/cs3-voice/runs/: outputs are never overwritten. Use a new --round.`);
if (process.argv.includes('--dry')) process.exit(0);

const approvalId = option('approval');
const approval = readApprovals().find((a) => a.id === approvalId);
if (!approvalId || !approval) fail(`--approval names the approval this run is spent under (docs/paid-requests/approvals.json)${approvalId ? `; there is no '${approvalId}'` : ''}. Nothing was sent.`);
if (approval!.status !== 'open' || !approval!.models.includes(model) || approval!.prices?.[model]?.inPerM === undefined)
  fail(`The approval '${approvalId}' is closed, doesn't cover ${model}, or has no checked price for it. Nothing was sent.`);
const budget = projectBudget(approvalId, 'cs3-voice-eval', round);
// Estimated before each request: the prompt at about 3 characters a token, and up to 6,000 tokens of
// reply and thinking, at the approval's prices; settled from the reply's own counts.
const estimate = (system: string, user: string) => {
  const p = approval!.prices![model];
  return Math.round(((((system.length + user.length) / 3) * p.inPerM! + 6000 * p.outPerM!) / 1e6) * 1e5) / 1e5;
};

let made: ReturnType<typeof makeProvider>;
try {
  made = makeProvider(model, process.env, timeout * 1000);
} catch (e) {
  fail(e instanceof ProviderError ? `${e.kind}: ${e.message}` : 'The provider could not be set up. No request was sent.');
}

const date = new Date().toISOString().slice(0, 10);
// Each finished conversation is appended as it ends, so a stopped run keeps every reply it paid for.
mkdirSync(OUT, { recursive: true });
const summary = await runEval(take, {
  provider: made!.provider,
  instruction,
  limit,
  minIntervalMs: Math.ceil(60_000 / rpm),
  secrets: made!.secrets,
  now: Date.now,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log: (line) => console.log(line),
  save: (rec) => appendFileSync(`${OUT}records.jsonl`, `${JSON.stringify(rec)}\n`),
  spend: {
    before: (system, user) => budget.before(model, estimate(system, user)),
    after: (key, reply) => budget.after(key, model, reply ? textCost(approval, model, reply.usage) : undefined, !reply),
  },
});

const meta = { round, model, instruction: instruction.version, date };
writeFileSync(`${OUT}summary.json`, JSON.stringify({ ...meta, at: new Date().toISOString(), requests: summary.requests, stoppedBecause: summary.stoppedBecause }, null, 1));
writeFileSync(`${OUT}outputs.md`, outputsMarkdown(take, summary, meta));
console.log(`Done: ${summary.requests} request(s) of ${limit}.${summary.stoppedBecause ? ` Stopped: ${summary.stoppedBecause}` : ''} Outputs: docs/cs3-voice/runs/${round}/outputs.md`);
