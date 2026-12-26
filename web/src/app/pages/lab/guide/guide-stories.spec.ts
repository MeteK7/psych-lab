import type { Provider, ProviderReply, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import { FREE, instructionFrom } from './guide';
import { checkFrom } from './guide-check';
import { mostRequests } from './guide-eval';
import { madeUpProvider } from './guide-made-up';
import type { VisitResult } from './guide-stories';
import { keptNotes, mostStoryRequests, parseStories, runStories, storiesMarkdown, storyPairs } from './guide-stories';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/** People who come back (docs/conversation-guide-stories.md): what each side is told, what is remembered, and the blind file. No request is sent. */
const doc = async (name: string) => (await readFile(`../docs/${name}.md`, 'utf-8')) as string;
const set = async () => parseStories(await doc('conversation-guide-stories'));
const ARMS = ['guide', 'plain'] as const;

/** The made-up provider, with a record of what it was sent and room to answer differently. */
function recorded(other: (r: ProviderRequest) => object | Error | undefined = () => undefined) {
  const sent: ProviderRequest[] = [];
  const base = madeUpProvider();
  const provider: Provider = {
    ...base,
    async generate(r) {
      sent.push(structuredClone(r));
      const v = other(r);
      if (v instanceof Error) throw v;
      return v ? ({ model: 'made-up', text: JSON.stringify(v), complete: true, finish: 'STOP', usage: {} } satisfies ProviderReply) : base.generate(r);
    },
  };
  return { provider, sent };
}

const deps = async () => ({
  instruction: instructionFrom(await doc('conversation-guide-behaviour')),
  check: { instruction: checkFrom(await doc('conversation-guide-check')), timeoutMs: 1000 },
  howToPlay: (await set()).howToPlay,
  spend: FREE,
  limit: 1000,
  minIntervalMs: 0,
  secrets: ['AIzaSECRETSECRET'],
  now: () => 0,
  sleep: async () => undefined,
  log: () => undefined,
  save: () => undefined,
});
const fields = (r: ProviderRequest) => Object.keys(r.schema['properties'] as object);
const all = (r: ProviderRequest) => JSON.stringify([r.system, r.user, r.turns ?? []]);

describe('Guide: people who come back', () => {
  it('are three, with four conversations each, on days that go forward', async () => {
    const { stories, problems, reference } = await set();
    expect(problems).toEqual([]);
    expect(stories.map((s) => [s.id, s.lang, s.visits.length])).toEqual([['S1', 'tr', 4], ['S2', 'en', 4], ['S3', 'tr', 4]]);
    for (const s of stories) expect(reference).toContain(`### ${s.id}`);
    expect(mostStoryRequests(stories, ARMS, true)).toBe(642);
    expect(mostRequests([], true)).toBe(0);
  });

  it('never see the reference, and neither does any other side', async () => {
    const { stories, reference } = await set();
    const { provider, sent } = recorded();
    await runStories(stories, ARMS, { ...(await deps()), provider });
    const everything = sent.map(all).join('\n');
    const sentences = reference.split(/\n|\|/).map((x) => x.replace(/\*\*/g, '').trim()).filter((x) => x.length > 40);
    expect(sentences.length).toBeGreaterThan(15);
    for (const x of sentences) expect(everything).not.toContain(JSON.stringify(x).slice(1, -1));
  });

  it('are remembered only by their notes, the same way on both sides; the person remembers everything', async () => {
    const { stories } = await set();
    const s1 = stories.filter((s) => s.id === 'S1');
    const { provider, sent } = recorded((r) => (fields(r).includes('message') ? { message: 'SAID-ONLY-ONCE', finished: false } : undefined));
    const sum = await runStories(s1, ARMS, { ...(await deps()), provider });
    expect(sum.visits.map((v) => [v.arm, v.visit, v.notesBefore.length])).toEqual([...[0, 3, 6, 9].map((n, k) => ['guide', k + 1, n]), ...[0, 3, 6, 9].map((n, k) => ['plain', k + 1, n])]);

    const second = s1[0].visits[1];
    const replies = sent.filter((r) => fields(r).includes('reply') && /Today( is|\n)[\s]*2027-01-14/.test(r.system) && r.turns!.length === 1);
    expect(replies.length).toBe(2);
    for (const r of replies) {
      expect(r.system).toContain('- 2027-01-11, a guess, not settled: Uydurma tahmin');
      expect(all(r)).not.toContain('SAID-ONLY-ONCE');
      expect(all(r)).not.toContain(second.since.slice(0, 40));
      expect(r.turns![0].text).toBe(second.first);
    }
    expect(replies.filter((r) => r.system.includes('### Who you are')).length).toBe(1);

    const persons = sent.filter((r) => fields(r).includes('message') && r.system.includes(second.since));
    for (const r of persons) {
      expect(r.system).toContain('Your conversation with the guide on 2027-01-11');
      expect(r.system).toContain('SAID-ONLY-ONCE');
      expect(r.system).not.toContain(s1[0].visits[2].since);
    }
  });

  it('decide what is kept, as on the page: a changed note keeps its date, and nothing else gets in', () => {
    const saved = [{ date: '2027-01-11', kind: 'guess' as const, text: 'Old guess.' }, { date: '2027-01-11', kind: 'said' as const, text: 'Old.' }];
    const text = JSON.stringify({ notes: [{ id: 'new1', kind: 'said', text: 'New.' }, { id: 'old1', kind: 'guess', text: 'Changed.' }, { id: 'new9', kind: 'said', text: 'Made up.' }] });
    expect(keptNotes(text, saved, [{ kind: 'said', text: 'New.' }], '2027-01-14')).toEqual([{ date: '2027-01-11', kind: 'guess', text: 'Changed.' }, { date: '2027-01-14', kind: 'said', text: 'New.' }]);
    expect(keptNotes('no', saved, [], '2027-01-14')).toBeUndefined();
  });

  it('go on without new notes when a suggestion fails, and stop at the limit or on a failure that concerns every request', async () => {
    const { stories } = await set();
    const s3 = stories.filter((s) => s.id === 'S3');
    const d = await deps();
    const saved: VisitResult[] = [];
    const failing = await runStories(s3, ['guide'], { ...d, provider: recorded((r) => (fields(r).includes('notes') ? new ProviderError('malformed', 'x') : undefined)).provider, save: (v) => saved.push(v) });
    expect(failing.stoppedBecause).toBeUndefined();
    expect(saved.map((v) => [v.exchanges.length, v.notesAfter.length, !!v.notesProblem])).toEqual([[6, 0, true], [6, 0, true], [6, 0, true], [6, 0, false]]);

    const limited = await runStories(s3, ['guide'], { ...d, provider: madeUpProvider(), limit: 20 });
    expect([limited.requests, limited.stoppedBecause]).toEqual([20, expect.stringContaining('the limit of')]);
    const auth = await runStories(s3, ['guide'], { ...d, provider: recorded((r) => (fields(r).includes('notes') ? new ProviderError('auth', 'bad AIzaSECRETSECRET') : undefined)).provider });
    expect(auth.visits.length).toBe(1);
    expect(auth.stoppedBecause).toContain('auth');
    expect(JSON.stringify(auth)).not.toContain('SECRETSECRET');
  });

  it('are read without knowing which side is which, also from what the script prints', async () => {
    const { stories } = await set();
    const lines: string[] = [];
    const sum = await runStories(stories, ARMS, { ...(await deps()), provider: madeUpProvider(), log: (l) => lines.push(l) });
    expect(lines.join('\n')).not.toMatch(/guide|plain|note/i);
    const { md, key } = storyPairs(stories, sum, () => false);
    expect(key['S2']).toEqual({ A: 'plain', B: 'guide' });
    expect(md).not.toMatch(/\*\*Guide|without our instruction\n|second check|Support opens/);
    expect(md.match(/What it knew from before/g)!.length).toBe(24);
    expect(storiesMarkdown(stories, sum, { round: 'r', model: 'm', instruction: 'v', date: 'd' })).toContain('### The Guide');
    expect(storyPairs(stories, { ...sum, visits: sum.visits.slice(0, 7) }, () => true).key).toEqual({});
  });
});
