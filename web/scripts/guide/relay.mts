// A Conversation Guide (Lab only, 2026-12-16; docs/conversation-guide-build-plan.md). A local relay
// between the Lab page (/lab/guide) and Gemini, so the key stays in this window and never reaches the page.
//
// - It listens on 127.0.0.1 only, and answers only the development server's own page.
// - Each request is spent under an approval, within its limits across every run (docs/paid-requests/).
// - It keeps nothing and logs no text: the console shows only counts.
//
// Invented situations only, until the safety review is done and the provider is settled (the plan, step 3).
//
// From web/, without any AI:
//   node --import ./scripts/interpret/register.mjs scripts/guide/relay.mts --made-up
// With Gemini, in a PowerShell window where GEMINI_API_KEY is set, once a request limit is approved:
//   node --import ./scripts/interpret/register.mjs scripts/guide/relay.mts --model gemini-3.8-flash --approval <id> --logging-off-confirmed
//
// Options:
//   --made-up                 made-up replies: no key, no approval, nothing sent
//   --model, --approval       required otherwise: a checked model, and the approval to spend under
//   --logging-off-confirmed   required otherwise: you checked that the project's logging is off
//   --limit <n>               the most requests this relay sends before it stops answering (default 100)
//   --port <n>                default 8140
//   --timeout <s>             how long one request may take, in seconds (default 60)
import { readFileSync } from 'node:fs';
import { FREE, instructionFrom } from '../../src/app/pages/lab/guide/guide';
import { CHECK_WAIT_MS, checkFrom } from '../../src/app/pages/lab/guide/guide-check';
import { madeUpProvider } from '../../src/app/pages/lab/guide/guide-made-up';
import { RELAY_ORIGINS, RELAY_PORT } from '../../src/app/pages/lab/guide/guide-transport-config';
import { fail, flag, option, paid } from './paid.mts';
import { relayServer } from './relay-server.mts';

const limit = Number(option('limit') ?? 100);
const port = Number(option('port') ?? RELAY_PORT);
const timeout = Number(option('timeout') ?? 60);
if (!Number.isInteger(limit) || limit < 1) fail('--limit is a whole number, 1 or more.');
if (!(timeout >= 10 && timeout <= 300)) fail('--timeout is a number of seconds, from 10 to 300.');

const instruction = instructionFrom(readFileSync('../docs/conversation-guide-behaviour.md', 'utf-8'));
const check = { instruction: checkFrom(readFileSync('../docs/conversation-guide-check.md', 'utf-8')), timeoutMs: CHECK_WAIT_MS };
const madeUp = flag('made-up');
const source = madeUp
  ? { provider: madeUpProvider(400), spend: FREE, model: 'made-up replies', approval: 'none needed' }
  : paid('guide-relay', `relay-${new Date().toISOString().replace(/[:.]/g, '-')}`, timeout * 1000);

relayServer({
  provider: source.provider,
  instruction,
  check,
  spend: source.spend,
  limit,
  madeUp,
  origins: RELAY_ORIGINS,
  today: () => new Date().toLocaleDateString('sv-SE'),
  log: (line) => console.log(line),
}).listen(port, '127.0.0.1', () => {
  console.log(`Guide relay on http://127.0.0.1:${port}: ${source.model}, approval ${source.approval}, up to ${limit} requests, instruction ${instruction.version}, ${check.instruction.version}. One reply takes two to four requests.`);
  console.log('It keeps nothing and logs no text. Stop it with Ctrl+C.');
});
