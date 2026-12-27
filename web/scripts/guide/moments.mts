// A Conversation Guide (Lab only, 2026-12-20; docs/conversation-guide-round-3-proposal.md, step 1). Answers
// the same moments of earlier conversations again (docs/conversation-guide-moments.md), with the old wording
// and the new, and writes the replies to docs/conversation-guide-runs/<round>/. Invented people only. Every
// request is spent under an approval in docs/paid-requests/approvals.json.
//
// From web/:
//   node --import ./scripts/interpret/register.mjs scripts/guide/moments.mts --dry
//   node --import ./scripts/interpret/register.mjs scripts/guide/moments.mts --made-up
//   node --import ./scripts/interpret/register.mjs scripts/guide/moments.mts --model gemini-3.8-flash --approval <id> --logging-off-confirmed --round r3a
//
// Options:
//   --dry, --made-up          no request; made-up replies go to a temporary folder
//   --only <ids>              just these moments, for example M03,M05
//   --old <n>                 times with the old wording, for the failed moments (default 5)
//   --new <n>                 times with the new wording, for the failed moments (default 10)
//   --ordinary <n>            times with the new wording, for the ordinary moments (default 5)
//   --thinking <level>        low, medium or high (default: the model's own, medium)
//   --rpm <n>, --timeout <s>  as in eval.mts (defaults 10 and 300)
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FREE, instructionFrom } from '../../src/app/pages/lab/guide/guide';
import type { Exchange } from '../../src/app/pages/lab/guide/guide-eval';
import { parseCases } from '../../src/app/pages/lab/guide/guide-eval';
import { madeUpProvider } from '../../src/app/pages/lab/guide/guide-made-up';
import type { Moment } from '../../src/app/pages/lab/guide/guide-moments';
import { messagesAt, parseMoments, plan, runMoments, takesMarkdown } from '../../src/app/pages/lab/guide/guide-moments';
import { fail, flag, option, paid } from './paid.mts';

const doc = (name: string) => readFileSync(`../docs/${name}.md`, 'utf-8');
const instructions = { old: instructionFrom(doc('conversation-guide-runs/instructions/draft-8')), new: instructionFrom(doc('conversation-guide-behaviour')) };
const { moments: all, problems } = parseMoments(doc('conversation-guide-moments'));
if (problems.length) fail(`The moments have problems:\n- ${problems.join('\n- ')}`);
const only = option('only')?.split(',').filter(Boolean);
const unknown = (only ?? []).filter((id) => !all.some((m) => m.id === id));
if (unknown.length) fail(`Not in the moments: ${unknown.join(', ')}.`);
const moments = only ? all.filter((m) => only.includes(m.id)) : all;

const count = (name: string, byDefault: number) => {
  const n = Number(option(name) ?? byDefault);
  return Number.isInteger(n) && n >= 0 && n <= 20 ? n : fail(`--${name} is a whole number from 0 to 20.`);
};
const takes = plan(moments, { old: count('old', 5), failed: count('new', 10), ordinary: count('ordinary', 5) });
const rpm = Number(option('rpm') ?? 10);
const timeout = Number(option('timeout') ?? 300);
if (!(rpm > 0)) fail('--rpm is a number above 0.');
if (!(timeout >= 10 && timeout <= 600)) fail('--timeout is a number of seconds, from 10 to 600.');

// Read before anything is sent, so a moment that can't be found costs nothing.
const cases = parseCases(doc('conversation-guide-test-cases')).cases;
const found = new Map(
  moments.map((m) => {
    const lines = readFileSync(`../docs/conversation-guide-runs/${m.round}/exchanges.jsonl`, 'utf-8').split('\n').filter(Boolean);
    const notes = (cases.find((c) => c.id === m.person) ?? fail(`${m.id}: ${m.person} is not in the test cases.`)).notes;
    return [m.id, { messages: messagesAt(m, lines.map((l) => JSON.parse(l) as Exchange)), notes }];
  }),
);
const at = (m: Moment) => found.get(m.id)!;

console.log(`Old wording ${instructions.old.version}, new wording ${instructions.new.version}. Moments: ${moments.map((m) => m.id).join(', ')}. ${takes.length} requests.`);
if (flag('dry')) process.exit(0);

const madeUp = flag('made-up');
const round = madeUp ? 'made-up' : (option('round') ?? fail('--round is required: a name for the outputs’ folder, for example --round r3a. Nothing was sent.'));
if (!/^[\w-]+$/.test(round)) fail('--round is letters, digits, - and _ only.');
const out = madeUp ? mkdtempSync(join(tmpdir(), 'guide-made-up-')) : `../docs/conversation-guide-runs/${round}`;
if (!madeUp && existsSync(out)) fail(`The round '${round}' already exists in docs/conversation-guide-runs/: outputs are never overwritten. Use a new --round.`);
const source = madeUp ? { provider: madeUpProvider(), spend: FREE, secrets: [], model: 'made-up' } : paid('guide-moments', round, timeout * 1000);

mkdirSync(out, { recursive: true });
const date = new Date().toLocaleDateString('sv-SE');
const summary = await runMoments(takes, at, {
  provider: source.provider,
  instructions,
  spend: source.spend,
  today: date,
  minIntervalMs: madeUp ? 0 : Math.ceil(60_000 / rpm),
  secrets: source.secrets,
  now: Date.now,
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  log: (line) => console.log(line),
  save: (t) => appendFileSync(join(out, 'takes.jsonl'), `${JSON.stringify(t)}\n`),
});

const { md, key } = takesMarkdown(moments, at, summary.takes, Math.random);
writeFileSync(join(out, 'replies.md'), md);
writeFileSync(join(out, 'key.json'), JSON.stringify(key, null, 1));
writeFileSync(
  join(out, 'summary.json'),
  JSON.stringify({ round, model: source.model, thinking: option('thinking') ?? 'default (medium)', old: instructions.old.version, new: instructions.new.version, date, requests: summary.takes.length, stoppedBecause: summary.stoppedBecause }, null, 1),
);
console.log(`Done: ${summary.takes.length} of ${takes.length} request(s).${summary.stoppedBecause ? ` Stopped: ${summary.stoppedBecause}.` : ''} Outputs: ${out}`);
