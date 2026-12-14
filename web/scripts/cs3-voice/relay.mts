// CS3 voice (Lab only, 2026-12-14; docs/cs3-voice/plan.md). A local relay between the Lab page
// (/lab/cs3-voice) and Gemini, so the key stays in this window and never reaches the page.
//
// - It listens on 127.0.0.1 only, and answers only the development server's own page.
// - Each request is spent under an approval, within its limits across every run (docs/paid-requests/).
// - It keeps nothing and logs no text: a message is used for its one request and dropped. The console
//   shows only counts, and the ledger only requests, tokens and cost.
// - The page receives only what it may show: never the evaluation fields, and never the text of a reply
//   whose scope is heavy.
//
// Before you start it with real text, check in AI Studio that logging is off for the project
// (docs/cs3-voice/gemini-terms.md), then say so with --logging-off-confirmed.
//
// From web/, in a PowerShell window where GEMINI_API_KEY is set:
//   node --import ./scripts/interpret/register.mjs scripts/cs3-voice/relay.mts --model gemini-3.8-flash --approval <id> --logging-off-confirmed
//
// Options:
//   --model <id>              required; one of the checked models
//   --approval <id>           required: the approval its requests are spent under
//   --logging-off-confirmed   required: you checked that the project's logging is off
//   --limit <n>               the most requests this relay sends before it stops answering (default 30)
//   --port <n>                default 8130
//   --timeout <s>             how long one request may take, in seconds (default 60)
import { readFileSync } from 'node:fs';
import { projectBudget, readApprovals } from '../../tools/paid/ledger-files';
import { textCost } from '../../tools/paid/ledger';
import { ProviderError } from '../../src/app/pages/lab/interpret/provider';
import { instructionFrom } from '../../src/app/pages/lab/cs3-voice/voice';
import { RELAY_ORIGINS, RELAY_PORT } from '../../src/app/pages/lab/cs3-voice/voice-transport-config';
import { makeProvider } from '../interpret/providers/gemini.mts';
import { relayServer } from './relay-server.mts';

const option = (name: string) => {
  const k = process.argv.indexOf(`--${name}`);
  return k > 0 ? process.argv[k + 1] : undefined;
};
const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const model = option('model') ?? fail('--model is required, for example --model gemini-3.8-flash.');
const limit = Number(option('limit') ?? 30);
const port = Number(option('port') ?? RELAY_PORT);
const timeout = Number(option('timeout') ?? 60);
if (!Number.isInteger(limit) || limit < 1) fail('--limit is a whole number, 1 or more.');
if (!(timeout >= 10 && timeout <= 300)) fail('--timeout is a number of seconds, from 10 to 300.');
if (!process.argv.includes('--logging-off-confirmed'))
  fail('Check in AI Studio that logging is off for this project (docs/cs3-voice/gemini-terms.md), then start again with --logging-off-confirmed. Nothing was started.');

const approvalId = option('approval');
const approval = readApprovals().find((a) => a.id === approvalId);
if (!approvalId || !approval) fail(`--approval names the approval the relay's requests are spent under (docs/paid-requests/approvals.json)${approvalId ? `; there is no '${approvalId}'` : ''}. Nothing was started.`);
if (approval!.status !== 'open' || !approval!.models.includes(model) || approval!.prices?.[model]?.inPerM === undefined)
  fail(`The approval '${approvalId}' is closed, doesn't cover ${model}, or has no checked price for it. Nothing was started.`);

const instruction = instructionFrom(readFileSync('../docs/cs3-voice/instruction.md', 'utf-8'));
let made: ReturnType<typeof makeProvider>;
try {
  made = makeProvider(model, process.env, timeout * 1000);
} catch (e) {
  fail(e instanceof ProviderError ? `${e.kind}: ${e.message}` : 'The provider could not be set up. Nothing was started.');
}
const started = new Date().toISOString().replace(/[:.]/g, '-');
const budget = projectBudget(approvalId, 'cs3-voice-relay', `relay-${started}`);
const estimate = (system: string, user: string) => {
  const p = approval!.prices![model];
  return Math.round(((((system.length + user.length) / 3) * p.inPerM! + 6000 * p.outPerM!) / 1e6) * 1e5) / 1e5;
};

relayServer({
  provider: made!.provider,
  instruction,
  limit,
  origins: RELAY_ORIGINS,
  log: (line) => console.log(line),
  spend: {
    before: (system, user) => budget.before(model, estimate(system, user)),
    after: (key, r) => budget.after(key, model, r ? textCost(approval, model, r.usage) : undefined, !r),
  },
}).listen(port, '127.0.0.1', () => {
  console.log(`CS3 voice relay on http://127.0.0.1:${port}: model ${model}, approval ${approvalId}, up to ${limit} requests, instruction ${instruction.version}.`);
  console.log('It keeps nothing and logs no text. Stop it with Ctrl+C.');
});
