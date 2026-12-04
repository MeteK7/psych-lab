import { expect, test } from '@playwright/test';

import { Attempt, ImageClient, REFERENCE_PROMPT, STYLE_PROMPT, SUBJECT_PROMPTS, Usage, costOf, failure, geminiImageProvider } from './gemini-image-provider';
import { providerFor } from './providers';
import { earlierRun, readReference, runDir } from './run-dir';
import { Approval, Budget, BudgetRefused, LedgerLine, refusal, textCost, usageOf } from '../paid/ledger';

// The Gemini image provider's rules, with a fake client: nothing here reaches a network.

/** A PNG's first bytes: its signature and an IHDR chunk saying 64 × 48. */
function png(): string {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 64, 0, 0, 0, 48]);
  return Buffer.from(b).toString('base64');
}

type Sent = Parameters<ImageClient['models']['generateContent']>[0];

function fake(fail?: Error, usage?: Usage): { client: ImageClient; sent: Sent[] } {
  const sent: Sent[] = [];
  return {
    sent,
    client: {
      models: {
        async generateContent(r) {
          sent.push(r);
          if (fail) throw fail;
          return { candidates: [{ content: { parts: [{ inlineData: { data: png(), mimeType: 'image/png' } }] } }], ...(usage ? { usageMetadata: usage } : {}) };
        },
      },
    },
  };
}

const brief = (subject: string) => ({ area: 'cognitive', frame: 'square', subject }) as never;

test('sends only the fixed style and the subject’s fixed phrase, asking for one PNG at 1K', async () => {
  const { client, sent } = fake();
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-3.1-flash-image', { maxRequests: 4, ceilingUsd: 1 }, 2, (a) => log.push(a));
  const out = await p.generate({ brief: brief('person-seated'), seed: 'pilot' });
  expect(out.map((c) => [c.format, c.width, c.height])).toEqual([['png', 64, 48], ['png', 64, 48]]);
  expect(sent.map((r) => r.contents)).toEqual([`${STYLE_PROMPT} ${SUBJECT_PROMPTS['person-seated']}`, `${STYLE_PROMPT} ${SUBJECT_PROMPTS['person-seated']}`]);
  expect(sent[0].config).toMatchObject({ responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1', imageSize: '1K' } });
  expect(log.map((a) => [a.request, a.outcome, a.estimatedUsd])).toEqual([[1, 'sent', 0.067], [1, 'image', 0.067], [2, 'sent', 0.134], [2, 'image', 0.134]]);
});

test('never sends the request that would pass the request count or the cost ceiling', async () => {
  const counted = fake();
  const p = geminiImageProvider(counted.client, 'gemini-3.1-flash-image', { maxRequests: 3, ceilingUsd: 10 }, 2, () => undefined);
  await p.generate({ brief: brief('phone'), seed: 'a' });
  await expect(p.generate({ brief: brief('laptop'), seed: 'b' })).rejects.toThrow(/caps would be passed/);
  expect(counted.sent).toHaveLength(3);

  const priced = fake();
  const q = geminiImageProvider(priced.client, 'gemini-3.1-flash-image', { maxRequests: 10, ceilingUsd: 0.1 }, 2, () => undefined);
  await expect(q.generate({ brief: brief('desk'), seed: 'c' })).rejects.toThrow(/caps would be passed/);
  expect(priced.sent).toHaveLength(1);
});

test('refuses a subject with no fixed phrase, sending nothing', async () => {
  const { client, sent } = fake();
  const p = geminiImageProvider(client, 'gemini-3.1-flash-image', { maxRequests: 4, ceilingUsd: 1 }, 1, () => undefined);
  await expect(p.generate({ brief: brief('stones'), seed: 'd' })).rejects.toThrow(/nothing was sent/);
  expect(sent).toHaveLength(0);
});

function answering(mimeType: string): { client: ImageClient; sent: unknown[] } {
  const sent: unknown[] = [];
  return {
    sent,
    client: {
      models: {
        async generateContent(r) {
          sent.push(r);
          return { candidates: [{ content: { parts: [{ inlineData: { data: 'AAAA', mimeType } }] } }] };
        },
      },
    },
  };
}

test('stops the run at the first response it can’t use, sending no more requests', async () => {
  // A JPEG with nothing to re-encode it, and a format it never takes.
  for (const [mime, toPng] of [['image/jpeg', undefined], ['image/webp', async () => Buffer.from(png(), 'base64')]] as const) {
    const { client, sent } = answering(mime);
    const log: Attempt[] = [];
    const p = geminiImageProvider(client, 'gemini-3.1-flash-image', { maxRequests: 12, ceilingUsd: 2 }, 2, (a) => log.push(a), toPng);
    await expect(p.generate({ brief: brief('phone'), seed: 'f' })).rejects.toThrow(new RegExp(`no usable picture \\(it held: ${mime.replace('/', '\\/')}\\)`));
    expect(sent).toHaveLength(1);
    expect(log.map((a) => a.outcome)).toEqual(['sent', 'no-image']);
  }
});

test('re-encodes a JPEG answer as a PNG, and says so in the log', async () => {
  const { client, sent } = answering('image/jpeg');
  const log: Attempt[] = [];
  const seen: Uint8Array[] = [];
  const p = geminiImageProvider(client, 'gemini-3.1-flash-image', { maxRequests: 12, ceilingUsd: 2 }, 2, (a) => log.push(a), async (jpeg) => {
    seen.push(jpeg);
    return Uint8Array.from(Buffer.from(png(), 'base64'));
  });
  const out = await p.generate({ brief: brief('laptop'), seed: 'g' });
  expect(sent).toHaveLength(2);
  expect(seen.map((b) => Buffer.from(b).toString('base64'))).toEqual(['AAAA', 'AAAA']);
  expect(out.map((c) => [c.format, c.width, c.height])).toEqual([['png', 64, 48], ['png', 64, 48]]);
  expect(log.filter((a) => a.outcome !== 'sent').map((a) => [a.outcome, a.note])).toEqual([['image', 'answered in image/jpeg; re-encoded as PNG'], ['image', 'answered in image/jpeg; re-encoded as PNG']]);
});

test('says what a failure means, and stops the run', async () => {
  expect(failure(new Error('429 RESOURCE_EXHAUSTED'))).toMatch(/quota/);
  expect(failure(new Error('403 PERMISSION_DENIED: billing not enabled'))).toMatch(/billing/);
  expect(failure(new Error('404 models/x is not found'))).toMatch(/model was not found/);
  const { client } = fake(new Error('429 RESOURCE_EXHAUSTED'));
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-3.1-flash-image', { maxRequests: 4, ceilingUsd: 1 }, 2, (a) => log.push(a));
  await expect(p.generate({ brief: brief('bag'), seed: 'e' })).rejects.toThrow(/quota/);
  // The request is on record before it goes out, and its failure after.
  expect(log.map((a) => a.outcome)).toEqual(['sent', 'error']);
});

test('is built only with a listed model, both caps and a key: otherwise nothing is sent', () => {
  const log = () => undefined;
  expect(() => providerFor({ provider: 'gemini-image', model: 'some-other-model', caps: { maxRequests: 1, ceilingUsd: 1 } }, {}, log)).toThrow(/isn't listed/);
  const budget = { before: () => 'k', after: () => undefined };
  expect(() => providerFor({ provider: 'gemini-image', model: 'gemini-3.1-flash-image', caps: { maxRequests: 1, ceilingUsd: 1 } }, {}, log)).toThrow(/names the approval/);
  expect(() => providerFor({ provider: 'gemini-image', model: 'gemini-3.1-flash-image', approval: 'a' }, {}, log, undefined, budget)).toThrow(/needs both caps/);
  expect(() => providerFor({ provider: 'gemini-image', model: 'gemini-3.1-flash-image', caps: { maxRequests: 1, ceilingUsd: 1 }, approval: 'a' }, {}, log, undefined, budget)).toThrow(/GEMINI_API_KEY is not set/);
  expect(providerFor({ provider: 'local-test' }, {}, log)?.id).toBe('local-test');
});

test('asks Nano Banana 2.1 for minimal thinking, and counts each request at the image price plus the allowance', async () => {
  const { client, sent } = fake();
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-nano-banana-2.1', { maxRequests: 3, ceilingUsd: 0.15 }, 3, (a) => log.push(a));
  await p.generate({ brief: brief('person-standing'), seed: 'full-set-a' });
  expect(sent).toHaveLength(3);
  expect(sent[0].config).toMatchObject({ responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1', imageSize: '1K' }, thinkingConfig: { thinkingLevel: 'MINIMAL' } });
  expect(log.filter((a) => a.outcome === 'sent').map((a) => a.estimatedUsd)).toEqual([0.044, 0.087, 0.131]);
  // A fourth would pass the ceiling at its estimate: never sent.
  await expect(p.generate({ brief: brief('person-standing'), seed: 'more' })).rejects.toThrow(/caps would be passed/);
  expect(sent).toHaveLength(3);
});

test('sends a reference picture before the words, only with the item that names one, and logs where it came from', async () => {
  const { client, sent } = fake();
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-nano-banana-2.1', { maxRequests: 4, ceilingUsd: 1 }, 1, (a) => log.push(a));
  const reference = { png: Uint8Array.from(Buffer.from(png(), 'base64')), path: 'generated/full-set-a/stage.person-standing-2.light.png', sha256: 'ab'.repeat(32) };
  await p.generate({ brief: brief('person-seated-b'), seed: 'full-set-b', reference });
  await p.generate({ brief: brief('laptop'), seed: 'full-set-b' });
  const first = sent[0].contents as readonly { role: string; parts: readonly Record<string, unknown>[] }[];
  expect(first).toHaveLength(1);
  expect(first[0].parts[0]).toEqual({ inlineData: { mimeType: 'image/png', data: png() } });
  expect(first[0].parts[1]).toEqual({ text: `${STYLE_PROMPT} ${REFERENCE_PROMPT} ${SUBJECT_PROMPTS['person-seated-b']}` });
  expect(sent[1].contents).toBe(`${STYLE_PROMPT} ${SUBJECT_PROMPTS['laptop']}`);
  expect(log.filter((a) => a.outcome === 'image').map((a) => a.reference)).toEqual([{ path: reference.path, sha256: reference.sha256 }, undefined]);
});

test('records what each reply says it used and what that cost, and keeps the ceiling by it', async () => {
  // 1000 tokens in, 200 thinking, one 1K image: $0.0015 + $0.0015 + $0.0336.
  const usage: Usage = { promptTokenCount: 1000, thoughtsTokenCount: 200, candidatesTokenCount: 1120, candidatesTokensDetails: [{ modality: 'IMAGE', tokenCount: 1120 }] };
  expect(costOf('gemini-nano-banana-2.1', usage)).toBe(0.0366);
  // Without the breakdown, all output is counted as image; without usage, nothing is known.
  expect(costOf('gemini-nano-banana-2.1', { promptTokenCount: 0, candidatesTokenCount: 2240 })).toBe(0.0672);
  expect(costOf('gemini-nano-banana-2.1', undefined)).toBeUndefined();
  // Run A's real reply: 120 in, 1,394 out of which 1,120 listed as image; the other 274 at the text price.
  expect(costOf('gemini-nano-banana-2.1', { promptTokenCount: 120, candidatesTokenCount: 1394, candidatesTokensDetails: [{ modality: 'IMAGE', tokenCount: 1120 }] })).toBe(0.03584);

  // A dear reply (lots of thinking) brings the stop sooner than the estimate would.
  const dear: Usage = { promptTokenCount: 1000, thoughtsTokenCount: 20_000, candidatesTokensDetails: [{ modality: 'IMAGE', tokenCount: 1120 }] };
  const { client, sent } = fake(undefined, dear);
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-nano-banana-2.1', { maxRequests: 10, ceilingUsd: 0.4 }, 10, (a) => log.push(a));
  await expect(p.generate({ brief: brief('phone'), seed: 'h' })).rejects.toThrow(/caps would be passed/);
  expect(log.find((a) => a.outcome === 'image')).toMatchObject({ usage: dear, costUsd: 0.1851 });
  expect(sent).toHaveLength(2);
});

test('takes a reference only as a PNG inside visual-exports, and writes a named run to its own folder', () => {
  expect(() => readReference('../secrets.png')).toThrow(/inside visual-exports/);
  expect(() => readReference('generated/x.jpg')).toThrow(/\.png path/);
  expect(() => readReference('generated/does-not-exist.png')).toThrow(/doesn't exist/);
  expect(runDir('request.json')).toMatch(/visual-exports[\\/]generated$/);
  expect(runDir('full-set-a.json')).toMatch(/visual-exports[\\/]generated[\\/]full-set-a$/);
});

test('refuses to run a live request file a second time: one approval, one run', () => {
  const log = [
    JSON.stringify({ run: 'full-set-a.json', at: '2026-12-01T11:48:50Z', outcome: 'sent' }),
    JSON.stringify({ run: 'full-set-b.json', at: '2026-12-01T13:03:54Z', outcome: 'sent' }),
    JSON.stringify({ run: 'full-set-b.json', at: '2026-12-01T13:03:55Z', outcome: 'image' }),
    JSON.stringify({ run: 'full-set-b.json', at: '2026-12-01T13:04:04Z', outcome: 'sent' }),
    'not json',
  ].join('\n');
  expect(earlierRun('full-set-b.json', log)).toEqual({ sent: 2, first: '2026-12-01T13:03:54Z' });
  expect(earlierRun('full-set-c.json', log)).toBeUndefined();
});

test('an approval limits its requests and spending across every run, not one request file', async () => {
  const approval: Approval = { id: 'run-b', date: '2026-12-01', approvedBy: 'project owner', purpose: 'p', words: 'Approve Run B', models: ['gemini-nano-banana-2.1'], maxRequests: 27, ceilingUsd: 1.2, status: 'open' };
  const ledger: LedgerLine[] = [];
  const budget = (run: string) => new Budget(() => [approval], () => ledger, (l) => ledger.push(l), 'run-b', 'visual-generate', run);
  // A first run spends all 27 requests; the same approval started again (another file, or the same) sends nothing.
  const first = budget('full-set-b.json');
  for (let k = 0; k < 27; k++) first.after(first.before('gemini-nano-banana-2.1', 0.0436), 'gemini-nano-banana-2.1', 0.037);
  expect(usageOf('run-b', ledger)).toEqual({ requests: 27, spentUsd: 0.999 });
  expect(() => budget('full-set-b-again.json').before('gemini-nano-banana-2.1', 0.0436)).toThrow(BudgetRefused);
  expect(() => budget('x').before('gemini-nano-banana-2.1', 0.0436)).toThrow(/allows 27 request\(s\) in all, and 27 have been sent/);

  // Spending: a request whose estimate would pass the ceiling is refused; an unanswered one counts at its estimate.
  const tight: Approval = { ...approval, id: 'tight', maxRequests: 100, ceilingUsd: 0.1 };
  const lines: LedgerLine[] = [];
  const b = new Budget(() => [tight], () => lines, (l) => lines.push(l), 'tight', 't', 'r');
  b.before('gemini-nano-banana-2.1', 0.0436); // never settled: counted at its estimate
  b.after(b.before('gemini-nano-banana-2.1', 0.0436), 'gemini-nano-banana-2.1', undefined, true);
  expect(usageOf('tight', lines).spentUsd).toBe(0.0872);
  expect(refusal([tight], 'tight', 'gemini-nano-banana-2.1', 0.0436, lines)).toMatch(/allows \$0.1 in all/);

  // No approval, an unknown one, a closed one, another model: refused.
  expect(refusal([approval], undefined, 'gemini-nano-banana-2.1', 0.04, [])).toMatch(/no approval is named/);
  expect(refusal([approval], 'nope', 'gemini-nano-banana-2.1', 0.04, [])).toMatch(/no approval 'nope'/);
  expect(refusal([{ ...approval, status: 'closed' }], 'run-b', 'gemini-nano-banana-2.1', 0.04, [])).toMatch(/closed/);
  expect(refusal([approval], 'run-b', 'gemini-3.1-flash-image', 0.04, [])).toMatch(/doesn't cover the model/);
  // Past its last day, its prices may no longer hold: refused.
  expect(refusal([{ ...approval, until: '2026-12-31' }], 'run-b', 'gemini-nano-banana-2.1', 0.04, [], '2027-01-01')).toMatch(/ran to 2026-12-31/);
  expect(refusal([{ ...approval, until: '2026-12-31' }], 'run-b', 'gemini-nano-banana-2.1', 0.04, [], '2026-12-31')).toBeUndefined();

  // The provider asks the budget before each request: refused, nothing reaches the service.
  const { client, sent } = fake();
  const log: Attempt[] = [];
  const p = geminiImageProvider(client, 'gemini-nano-banana-2.1', { maxRequests: 10, ceilingUsd: 10 }, 2, (a) => log.push(a), undefined, budget('another.json'));
  await expect(p.generate({ brief: brief('parcel'), seed: 's' })).rejects.toThrow(BudgetRefused);
  expect(sent).toHaveLength(0);
  expect(log.map((a) => a.outcome)).toEqual(['refused']);
});

test('prices a text reply at the approval’s prices, output and thinking at the output price', () => {
  const a = { prices: { m: { inPerM: 0.5, outPerM: 3, checked: 'd' } } } as unknown as Approval;
  expect(textCost(a, 'm', { input: 4000, output: 1000, thinking: 500, total: 5500 })).toBe(0.0065);
  expect(textCost(a, 'other', { input: 1 })).toBeUndefined();
});
