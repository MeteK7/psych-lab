// A Conversation Guide (Lab only, 2026-12-24; docs/conversation-guide-understanding-test.md): invented people
// who come back over several weeks (docs/conversation-guide-stories.md). Writes to
// docs/conversation-guide-runs/<round>/. Invented people only; paid requests need an open approval.
//
// From web/:
//   node --import ./scripts/interpret/register.mjs scripts/guide/stories.mts --dry
//   node --import ./scripts/interpret/register.mjs scripts/guide/stories.mts --made-up
//   node --import ./scripts/interpret/register.mjs scripts/guide/stories.mts --only S1 --model gemini-3.8-flash --approval <id> --logging-off-confirmed --round l1
//
// Options: --dry, --made-up, --only <ids>, --limit <n>, --rpm <n> (default 10), --timeout <s> (default 120).
// The Guide's replies pass the second check, as on the page.
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FREE, instructionFrom } from '../../src/app/pages/lab/guide/guide';
import { checkFrom } from '../../src/app/pages/lab/guide/guide-check';
import { madeUpProvider } from '../../src/app/pages/lab/guide/guide-made-up';
import { mostStoryRequests, parseStories, runStories, storiesMarkdown, storyPairs } from '../../src/app/pages/lab/guide/guide-stories';
import { fail, flag, option, paid } from './paid.mts';

const ARMS = ['guide', 'plain'] as const;
const instruction = instructionFrom(readFileSync('../docs/conversation-guide-behaviour.md', 'utf-8'));
const check = { instruction: checkFrom(readFileSync('../docs/conversation-guide-check.md', 'utf-8')), timeoutMs: 180_000 };
const set = parseStories(readFileSync('../docs/conversation-guide-stories.md', 'utf-8'));
if (set.problems.length) fail(`The stories have problems:\n- ${set.problems.join('\n- ')}`);
const only = option('only')?.split(',').filter(Boolean);
const unknown = (only ?? []).filter((id) => !set.stories.some((s) => s.id === id));
if (unknown.length) fail(`Not in the stories: ${unknown.join(', ')}.`);
const stories = only ? set.stories.filter((s) => only.includes(s.id)) : set.stories;

const most = mostStoryRequests(stories, ARMS, true);
const limit = Number(option('limit') ?? most);
const rpm = Number(option('rpm') ?? 10);
const timeout = Number(option('timeout') ?? 120);
if (!Number.isInteger(limit) || limit < 1) fail('--limit is a whole number, 1 or more.');
if (!(rpm > 0)) fail('--rpm is a number above 0.');
if (!(timeout >= 10 && timeout <= 600)) fail('--timeout is a number of seconds, from 10 to 600.');
console.log(`Instruction ${instruction.version}, ${check.instruction.version}. People: ${stories.map((s) => `${s.id} (${mostStoryRequests([s], ARMS, true)})`).join(', ')}. Up to ${most} requests; this run's limit is ${limit}.`);
if (flag('dry')) process.exit(0);

const madeUp = flag('made-up');
const round = madeUp ? 'made-up' : (option('round') ?? fail('--round is required: a name for the outputs’ folder, for example --round l1. Nothing was sent.'));
if (!/^[\w-]+$/.test(round)) fail('--round is letters, digits, - and _ only.');
const out = madeUp ? mkdtempSync(join(tmpdir(), 'guide-stories-')) : `../docs/conversation-guide-runs/${round}`;
if (!madeUp && existsSync(out)) fail(`The round '${round}' already exists in docs/conversation-guide-runs/: outputs are never overwritten. Use a new --round.`);
const source = madeUp ? { provider: madeUpProvider(), spend: FREE, secrets: [], model: 'made-up' } : paid('guide-stories', round, timeout * 1000);

mkdirSync(out, { recursive: true });
const sum = await runStories(stories, ARMS, {
  provider: source.provider,
  instruction,
  check,
  howToPlay: set.howToPlay,
  spend: source.spend,
  limit,
  minIntervalMs: madeUp ? 0 : Math.ceil(60_000 / rpm),
  secrets: source.secrets,
  now: Date.now,
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  log: (line) => console.log(line),
  save: (v) => appendFileSync(join(out, 'visits.jsonl'), `${JSON.stringify(v)}\n`),
});

const meta = { round, model: source.model, instruction: `${instruction.version} with ${check.instruction.version}`, date: new Date().toLocaleDateString('sv-SE') };
writeFileSync(join(out, 'summary.json'), JSON.stringify({ ...meta, requests: sum.requests, stoppedBecause: sum.stoppedBecause }, null, 1));
const pairs = storyPairs(stories, sum, () => Math.random() < 0.5);
writeFileSync(join(out, 'pairs.md'), pairs.md);
writeFileSync(join(out, 'pairs-key.json'), JSON.stringify(pairs.key, null, 1));
writeFileSync(join(out, 'outputs.md'), storiesMarkdown(stories, sum, meta));
console.log(`Done: ${sum.requests} request(s) of ${limit}.${sum.stoppedBecause ? ` Stopped: ${sum.stoppedBecause}.` : ''} Outputs: ${out}`);
