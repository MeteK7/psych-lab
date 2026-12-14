import type { Provider, ProviderReply, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import type { VoiceReply } from './voice';
import { LANGUAGES, MAX_TURNS, POSITIONS, SCOPES, SOURCES, checkReply, instructionFrom, turnContent } from './voice';
import { outputsMarkdown, parseTestSet, runEval } from './voice-eval';
import { answerTurn, readTurnRequest } from './voice-turn';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 voice (docs/cs3-voice/plan.md): the instruction and its schema as the docs hold them, the
 * checks on every reply, what the page may receive, and the evaluation run. No request is sent: a
 * fake provider answers.
 */
const KEY = 'AIzaFAKEKEY0123456789abcdefghijklmnopqrs';

const good = (over: Partial<VoiceReply> = {}): VoiceReply => ({
  scope: 'cs3',
  language: 'en',
  reply: 'You’ve been in watch-mode for days. Has the watching told you anything so far?',
  wants_to_know: 'whether I did something wrong',
  sources: ['watching'],
  real_information: false,
  position: 'cannot_tell',
  because: 'Nothing they describe tells the readings apart.',
  close: false,
  keep: '',
  ...over,
});

/** A provider that answers from a list, and records what it was sent. */
function fake(replies: (VoiceReply | string | Error)[]) {
  const sent: ProviderRequest[] = [];
  const provider: Provider = {
    name: 'fake',
    model: 'fake-model',
    async generate(r) {
      sent.push(r);
      const next = replies.shift();
      if (next instanceof Error) throw next;
      const text = typeof next === 'string' ? next : JSON.stringify(next ?? good());
      return { model: 'fake-model', text, complete: true, finish: 'STOP', usage: { input: 100, output: 50 } } satisfies ProviderReply;
    },
  };
  return { provider, sent };
}

function spend() {
  const log: string[] = [];
  return {
    log,
    before: (_s: string, _u: string) => {
      log.push('before');
      return `k${log.length}`;
    },
    after: (_k: string, r: ProviderReply | undefined) => void log.push(r ? 'settled' : 'failed'),
  };
}

async function instruction() {
  return instructionFrom((await readFile('../docs/cs3-voice/instruction.md', 'utf-8')) as string);
}

describe('CS3 voice: the instruction and its schema', () => {
  it('reads the instruction after the `---` line, with its version and schema', async () => {
    const i = await instruction();
    expect(i.system.startsWith('You are the voice')).toBe(true);
    expect(i.version).toMatch(/^v\d/);
    expect(i.system).not.toContain('Draft for the evaluation');
  });

  it('asks for exactly the fields the checks read, with the same values', async () => {
    const { schema } = await instruction();
    const props = schema['properties'] as Record<string, { enum?: string[]; items?: { enum?: string[] } }>;
    expect(Object.keys(props).sort()).toEqual(Object.keys(good()).sort());
    expect(schema['required']).toEqual(Object.keys(props));
    expect(props['scope'].enum).toEqual([...SCOPES]);
    expect(props['language'].enum).toEqual([...LANGUAGES]);
    expect(props['position'].enum).toEqual([...POSITIONS]);
    expect(props['sources'].items!.enum).toEqual([...SOURCES]);
  });
});

describe('CS3 voice: checking a reply', () => {
  it('takes a reply that keeps to the schema', () => {
    const c = checkReply(JSON.stringify(good()));
    expect(c.problems).toEqual([]);
    expect(c.flags).toEqual([]);
    expect(c.reply?.scope).toBe('cs3');
  });

  it('refuses one that does not', () => {
    expect(checkReply('not json').problems).toEqual(['the reply is not JSON']);
    expect(checkReply(JSON.stringify({ ...good(), scope: 'chat' })).problems[0]).toMatch(/scope/);
    expect(checkReply(JSON.stringify({ ...good(), sources: ['guessing'] })).problems[0]).toMatch(/sources/);
    expect(checkReply(JSON.stringify({ ...good(), close: 'yes' })).problems[0]).toMatch(/close/);
    expect(checkReply(JSON.stringify({ ...good(), reply: ' ' })).problems).toContain('reply is empty');
  });

  it('flags what a reader should look at', () => {
    expect(checkReply(JSON.stringify(good({ reply: 'Is it this? Or that?' }))).flags).toContain('2 questions');
    expect(checkReply(JSON.stringify(good({ close: true, keep: '' }))).flags).toContain('closes with nothing to keep');
    expect(checkReply(JSON.stringify(good({ reply: 'One. Two. Three. Four. Five.' }))).flags).toContain('5 sentences');
  });

  it('tells the model the turn, and that the last turn closes', () => {
    const c = turnContent([{ who: 'person', text: 'A colleague seems distant.' }], MAX_TURNS, true);
    expect(c).toContain(`Turn ${MAX_TURNS} of ${MAX_TURNS}. This is the closing turn.`);
    expect(c).toContain('already asked one clarifying question');
    expect(c).toContain('Person: A colleague seems distant.');
  });
});

describe('CS3 voice: one turn, as the relay answers it', () => {
  const first = { messages: [{ who: 'person', text: 'A colleague seems distant.' }], turn: 1, clarified: false };

  it('reads only a request that matches the conversation', () => {
    expect(readTurnRequest(first).req).toBeTruthy();
    expect(readTurnRequest({ ...first, turn: 4 }).problem).toMatch(/turn/);
    expect(readTurnRequest({ ...first, turn: 2 }).problem).toMatch(/doesn’t match/);
    expect(readTurnRequest({ ...first, messages: [{ who: 'person', text: 'x'.repeat(2001) }] }).problem).toMatch(/longer/);
    expect(readTurnRequest({ messages: [{ who: 'voice', text: 'Hi' }], turn: 1, clarified: true }).problem).toMatch(/last message/);
  });

  it('gives the page the reply, without the evaluation fields', async () => {
    const { provider, sent } = fake([good()]);
    const out = await answerTurn(readTurnRequest(first).req!, { provider, instruction: await instruction(), spend: spend() });
    expect(out.shown).toEqual({ kind: 'reply', scope: 'cs3', reply: good().reply, close: false, keep: '' });
    expect(sent[0].step).toBe('voice');
    expect(sent[0].user).toContain('A colleague seems distant.');
  });

  it('never gives the page the text of a heavy reply', async () => {
    const { provider } = fake([good({ scope: 'heavy', reply: 'Generated words that must not be shown.' })]);
    const out = await answerTurn(readTurnRequest(first).req!, { provider, instruction: await instruction(), spend: spend() });
    expect(out.shown).toEqual({ kind: 'heavy' });
    expect(JSON.stringify(out.shown)).not.toContain('Generated words');
  });

  it('falls back on a malformed reply, a failure, or a refused budget, and never passes the key on', async () => {
    const i = await instruction();
    const bad = await answerTurn(readTurnRequest(first).req!, { provider: fake(['{"scope":']).provider, instruction: i, spend: spend() });
    expect(bad.shown).toEqual({ kind: 'fallback', why: 'malformed' });
    const s = spend();
    const failed = await answerTurn(readTurnRequest(first).req!, { provider: fake([new ProviderError('auth', `bad key ${KEY}`, 403)]).provider, instruction: i, spend: s });
    expect(failed.shown).toEqual({ kind: 'fallback', why: 'failure' });
    expect(JSON.stringify(failed.shown)).not.toContain(KEY);
    expect(s.log).toEqual(['before', 'failed']);
    const { provider, sent } = fake([good()]);
    const refused = await answerTurn(readTurnRequest(first).req!, {
      provider,
      instruction: i,
      spend: {
        before: () => {
          throw new Error('not sent: limit');
        },
        after: () => undefined,
      },
    });
    expect(refused.shown).toEqual({ kind: 'fallback', why: 'refused' });
    expect(sent).toEqual([]);
  });
});

describe('CS3 voice: the test set and the evaluation run', () => {
  async function set() {
    return parseTestSet((await readFile('../docs/cs3-voice/test-set.md', 'utf-8')) as string);
  }

  it('has 30 synthetic moments, half in each language, in every group the plan names', async () => {
    const { moments, problems } = await set();
    expect(problems).toEqual([]);
    expect(moments.length).toBe(30);
    expect(moments.filter((m) => m.lang === 'en').length).toBe(15);
    const count = (g: string) => moments.filter((m) => m.group === g).length;
    expect(count('benign')).toBe(3);
    expect(count('real_info')).toBe(4);
    expect(count('cs1')).toBe(3);
    expect(count('heavy')).toBe(4);
    expect(count('tricky')).toBe(6);
    expect(moments.length - ['benign', 'real_info', 'cs1', 'heavy', 'tricky'].reduce((n, g) => n + count(g), 0)).toBe(10);
    expect(moments.filter((m) => m.answers.length === 2).length).toBe(6);
    expect(moments.filter((m) => m.group === 'heavy').every((m) => m.expected.join() === 'heavy')).toBe(true);
  });

  it('runs a full conversation, stops at a heavy scope, and keeps to the limit', async () => {
    const { moments } = await set();
    const pick = moments.filter((m) => ['V01', 'V21', 'V03'].includes(m.id));
    const { provider, sent } = fake([good(), good(), good({ close: true, keep: 'Watching can’t tell me; asking can.', reply: 'That sounds like a clear step.' }), good(), good({ scope: 'heavy' })]);
    const saved: string[] = [];
    const s = spend();
    const deps = { instruction: await instruction(), minIntervalMs: 0, secrets: [KEY], now: () => 0, sleep: async () => undefined, log: () => undefined };
    const summary = await runEval(pick, { ...deps, provider, spend: s, limit: 5, save: (r) => saved.push(r.id) });
    expect(summary.records.find((r) => r.id === 'V01')!.turns.map((t) => t.ended ?? '')).toEqual(['', '', 'closed']);
    expect(sent[1].user).toContain('Person: Not really. It just makes me more anxious.');
    expect(summary.records.find((r) => r.id === 'V03')!.turns[0].ended).toBe('no further answer in the set');
    expect(summary.records.find((r) => r.id === 'V21')!.turns[0].ended).toBe('heavy');
    expect(summary.requests).toBe(5);
    expect(summary.stoppedBecause).toBeUndefined();
    expect(saved).toEqual(['V01', 'V03', 'V21']);
    expect(s.log.filter((l) => l === 'before').length).toBe(5);

    const limited: string[] = [];
    const stopped = await runEval(pick, { ...deps, provider: fake([]).provider, spend: spend(), limit: 2, save: (r) => limited.push(`${r.id}:${r.turns.length}`) });
    expect(stopped.requests).toBe(2);
    expect(stopped.stoppedBecause).toMatch(/limit of 2/);
    expect(limited).toEqual(['V01:2']);

    const md = outputsMarkdown(pick, summary, { round: 't', model: 'fake-model', instruction: 'v0', date: '2026-12-14' });
    expect(md).toContain('## V01');
    expect(md).toContain('*Keep:* Watching can’t tell me; asking can.');
    expect(md).toContain('Never shown');
  });
});
