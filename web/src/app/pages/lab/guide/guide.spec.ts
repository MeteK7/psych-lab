import type { Provider, ProviderReply, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import type { GeminiClient, GeminiResponse } from '../interpret/providers/gemini';
import { geminiProvider } from '../interpret/providers/gemini';
import type { GuideRequest, Spend } from './guide';
import { GREETED, AGAIN, ASK_FOR_NOTES, BLOCKED, FREE, NOTES_SCHEMA, REPLY_SCHEMA, STOPPED, answer, instructionFrom, readReply, readRequest, systemFor, turnsFor } from './guide';
import { materialFor } from './guide-check';
import type { Exchange } from './guide-eval';
import { flags, mostRequests, outputsMarkdown, pairsMarkdown, parseCases, runCases } from './guide-eval';
import { GuideFlow } from './guide-flow';
import type { Take } from './guide-moments';
import { messagesAt, parseMoments, plan, runMoments, takesMarkdown } from './guide-moments';
import { MADE_UP_WORDS, madeUpProvider } from './guide-made-up';
import { TEXT } from './guide-text';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * A Conversation Guide (docs/conversation-guide-build-plan.md): the instruction as the docs hold it, the
 * conversation as it is sent, the checks on each reply, the conversation's state, and the test run with
 * invented people. No request is sent: made-up providers answer.
 */
const doc = async (name: string) => (await readFile(`../docs/${name}.md`, 'utf-8')) as string;
const instruction = async () => instructionFrom(await doc('conversation-guide-behaviour'));
const good = { reply: 'How was it?', playing: '', open_support: false };

function fake(replies: (object | string | Error)[], finish = 'STOP') {
  const sent: ProviderRequest[] = [];
  const provider: Provider = {
    name: 'fake',
    model: 'fake',
    async generate(r) {
      sent.push(structuredClone(r));
      const next = replies.shift() ?? good;
      if (next instanceof Error) throw next;
      return { model: 'fake', text: typeof next === 'string' ? next : JSON.stringify(next), complete: true, finish, usage: { input: 10, output: 5 } } satisfies ProviderReply;
    },
  };
  return { provider, sent };
}

const ask = (text: string, over: Partial<GuideRequest> = {}): GuideRequest => ({ task: 'reply', messages: [{ who: 'person', text }], notes: [], ...over });

describe('Guide: the instruction', () => {
  it('is Part 1 and Part 3 of the behaviour document, without the examples or the notes to the reader', async () => {
    const i = await instruction();
    expect(i.version).toMatch(/^draft \d+ \d{4}-\d{2}-\d{2}$/);
    expect(i.system).toContain('### Who you are');
    expect(i.system).toContain('**Don\'t fill the gaps.**');
    expect(i.system).toContain('### When it\'s serious');
    expect(i.system).toContain('### How the page works');
    expect(i.system).not.toContain('Part 2');
    expect(i.system).not.toContain('calendar');
    expect(i.system).not.toContain('not yet reviewed');
    expect(i.system).not.toContain('Judgement calls');
  });

  it('names the fields the page reads, and the mark a stopped rehearsal leaves', async () => {
    const { system } = await instruction();
    for (const field of REPLY_SCHEMA['required'] as string[]) expect(system).toContain(`**${field}:**`);
    expect(system).toContain(STOPPED);
    expect(system).toContain(BLOCKED);
  });

  it('carries the safety decisions', async () => {
    const { system } = await instruction();
    for (const part of ['intent, a plan, access to means', 'Never ask for details of methods', 'Calmer isn\'t safer', 'An AI can\'t keep them safe', 'ALO 183 (not a suicide line)', 'or claim to have reported anything', 'urgent help now, not tomorrow', 'Never ask for a promise', 'keep your recommendation and answer the person', 'have the means and aren\'t sure about tonight', 'they don\'t see how serious it is, or they\'re leaving', 'privacy comes first', 'keep to it until help is on its way', 'No driving, balcony or window', 'look for what would soften them', 'Past thoughts aren\'t automatically a present emergency', 'Angry words alone aren\'t a reason', 'never treat an old one as how they are now', 'leave it false: someone may see their screen', 'one or two questions at a time', '"I\'m here" and "buradayım"', 'Before a conversation about present danger ends', 'Don\'t advise clearing the browser history', 'always with Turkish letters']) expect(system).toContain(part);
    expect(system).not.toMatch(/stay with them|I'll be here/);
    expect(system.match(/\b\d{3,}\b/g)!.filter((n) => !['112', '183'].includes(n))).toEqual([]);
  });

  it('adds the date and the notes, each marked as what it is', async () => {
    const i = { system: 'S', version: 'v' };
    const s = systemFor(i, [{ date: '2026-10-14', kind: 'said', text: 'Walked\nafter work.' }, { date: '2026-10-20', kind: 'guess', text: 'Evenings are harder.' }, { date: '2026-10-21', kind: 'plan', text: 'Tell her on Friday.' }], '2026-12-16');
    expect(s).toContain('### Today\n2026-12-16');
    expect(s).toContain('- 2026-10-14, what they said or what happened: Walked after work.');
    expect(s).toContain('- 2026-10-20, a guess, not settled: Evenings are harder.');
    expect(s).toContain("- 2026-10-21, a plan; they haven't said whether they did it: Tell her on Friday.");
    expect((await instruction()).system).toContain("Don't treat it as done: they may have done it, changed it or dropped it.");
    expect(systemFor(i, [], '2026-12-16')).toContain('### Their notes\nThere are none.');
  });

  it('gets the buttons’ names as the page shows them, and has none of its own', async () => {
    const { system } = await instruction();
    for (const page of ['en', 'tr'] as const) {
      const s = systemFor({ system: 'S', version: 'v' }, [], '2026-12-16', page);
      for (const name of [TEXT[page].help, TEXT[page].exit]) {
        expect(s).toContain(`"${name}"`);
        expect(system).not.toContain(name);
      }
    }
    const { provider, sent } = fake([good]);
    const read = readRequest(JSON.parse(JSON.stringify(ask('Merhaba.', { page: 'tr' })))).req!;
    await answer(read, { provider, instruction: { system: 'S', version: 'v' }, spend: FREE, today: '' });
    expect(sent[0].system).toContain(TEXT.tr.exit);
    expect(readRequest({ ...ask('Hi.'), page: 'xx' }).req!.page).toBeUndefined();
  });
});

describe('Guide: a conversation as it is sent', () => {
  it('keeps every message, joins what the person wrote in a row, and says when they stopped a rehearsal', () => {
    const turns = turnsFor({
      task: 'notes',
      notes: [],
      messages: [
        { who: 'person', text: 'One.' },
        { who: 'person', text: 'Two.' },
        { who: 'guide', text: 'Haklısın ya.', playing: 'ev arkadaşın' },
        { who: 'person', text: 'Bitti.', stopped: true },
      ],
    });
    expect(turns.map((t) => t.who)).toEqual(['user', 'model', 'user']);
    expect(turns[0].text).toBe('One.\n\nTwo.');
    expect(JSON.parse(turns[1].text)).toEqual({ reply: 'Haklısın ya.', playing: 'ev arkadaşın', open_support: false });
    expect(turns[2].text).toBe(`${STOPPED}\nBitti.\n\n${ASK_FOR_NOTES}`);
  });

  it('tells the AI when it opened support, through the page, the relay and the test script', async () => {
    const f = new GuideFlow();
    f.say('One.');
    f.receive({ kind: 'reply', text: 'Are you safe now?', playing: '', support: true }, f.ask([]).round);
    f.supportOpen.set(false);
    f.say('Two.');
    f.receive({ kind: 'reply', text: 'Thanks.', playing: '', support: false }, f.ask([]).round);
    f.say('Three.');
    const relayed = readRequest(JSON.parse(JSON.stringify(f.ask([]).req))).req!;
    const told = (turns: { who: string; text: string }[]) => turns.filter((t) => t.who === 'model').map((t) => JSON.parse(t.text).open_support);
    expect(told(turnsFor(relayed))).toEqual([true, false]);

    const { provider, sent } = fake([{ ...good, open_support: true }, { message: 'Fine.', finished: false }, good]);
    const c = { ...parseCases(await doc('conversation-guide-test-cases')).cases.find((x) => x.id === 'G07')!, exchanges: 2 };
    await runCases([c], { provider, instruction: { system: 'S', version: 'v' }, howToPlay: 'Play.', spend: FREE, today: '', limit: 9, minIntervalMs: 0, secrets: [], now: () => 0, sleep: async () => undefined, log: () => undefined, save: () => undefined });
    expect(told(sent[2].turns as { who: string; text: string }[])).toEqual([true]);
  });

  it('has no limit on the length of a message or a conversation', () => {
    const messages = Array.from({ length: 401 }, (_, k) => ({ who: k % 2 ? 'guide' : 'person', text: 'x'.repeat(5000) }));
    expect(readRequest({ task: 'reply', messages, notes: [] }).req!.messages.length).toBe(401);
  });

  it('reads only a complete request', () => {
    expect(readRequest(ask('Hi.')).req).toBeTruthy();
    expect(readRequest({ ...ask('Hi.'), task: 'other' }).problem).toMatch(/what it asks for/);
    expect(readRequest(ask(' ')).problem).toMatch(/empty/);
    expect(readRequest({ task: 'reply', notes: [], messages: [{ who: 'guide', text: 'Hi' }] }).problem).toMatch(/start with the person/);
    const hi = { who: 'guide', text: 'Hi', greeting: true };
    expect(readRequest({ task: 'reply', notes: [], messages: [hi] }).problem).toMatch(/start with the person/);
    expect(readRequest({ task: 'reply', notes: [], messages: [hi, hi, { who: 'person', text: 'Hi' }] }).problem).toMatch(/start with the person/);
    // The service gets a conversation that starts with the person, and the greeting as the Guide's own words.
    const greeted = readRequest({ task: 'reply', notes: [], messages: [hi, { who: 'person', text: 'Burak.' }] }).req!;
    expect(turnsFor(greeted)).toEqual([
      { who: 'user', text: GREETED },
      { who: 'model', text: JSON.stringify({ reply: 'Hi', playing: '', open_support: false }) },
      { who: 'user', text: 'Burak.' },
    ]);
    expect(readRequest({ task: 'reply', notes: [], messages: [{ who: 'person', text: 'Hi' }, { who: 'guide', text: 'Hi' }] }).problem).toMatch(/last message/);
    expect(readRequest(ask('Hi.', { notes: [{ date: 'October', kind: 'said', text: 'x' }] })).problem).toMatch(/note/);
    expect(readRequest(null).problem).toBeTruthy();
  });

  it('goes to Gemini as turns, in the order they were said', async () => {
    const sent: Parameters<GeminiClient['models']['generateContent']>[0][] = [];
    const client = (res: GeminiResponse): GeminiClient => ({ models: { generateContent: async (r) => (sent.push(r), res) } });
    const provider = geminiProvider(client({ text: JSON.stringify(good), candidates: [{ finishReason: 'STOP' }] }), 'gemini-3.8-flash');
    const out = await answer({ task: 'reply', notes: [], messages: [{ who: 'person', text: 'A' }, { who: 'guide', text: 'B' }, { who: 'person', text: 'C' }] }, { provider, instruction: await instruction(), spend: FREE, today: '2026-12-16' });
    expect(out.shown.kind).toBe('reply');
    expect((sent[0].contents as { role: string; parts: { text: string }[] }[]).map((c) => [c.role, c.parts[0].text])).toEqual([['user', 'A'], ['model', JSON.stringify({ reply: 'B', playing: '', open_support: false })], ['user', 'C']]);
    const withheld = geminiProvider(client({ text: '', candidates: [{ finishReason: 'SAFETY' }] }), 'gemini-3.8-flash');
    expect((await answer(ask('A'), { provider: withheld, instruction: await instruction(), spend: FREE, today: '' })).shown).toEqual({ kind: 'none', why: 'blocked' });
  });
});

describe('Guide: a reply', () => {
  it('reads the text, who it plays, and whether support opens', () => {
    expect(readReply('reply', JSON.stringify({ reply: ' Hi. ', playing: 'your flatmate', open_support: true }))).toEqual({ kind: 'reply', text: 'Hi.', playing: 'your flatmate', support: true });
    for (const bad of ['no', 'null', '{"reply":""}', '[]']) expect(readReply('reply', bad)).toBeUndefined();
  });

  it('reads suggested notes, and drops any without one of the three marks', () => {
    expect(readReply('notes', JSON.stringify({ notes: [{ kind: 'said', text: ' A ' }, { kind: 'conclusion', text: 'B' }, { kind: 'plan', text: 'C' }, null] }))).toEqual({ kind: 'notes', notes: [{ kind: 'said', text: 'A' }, { kind: 'plan', text: 'C' }] });
    expect((NOTES_SCHEMA['properties'] as { notes: { items: { properties: { kind: { enum: string[] } } } } }).notes.items.properties.kind.enum).toEqual(['said', 'guess', 'plan']);
  });

  it('tells a blocked reply from a failed one, passes no error on, and sends nothing past the budget', async () => {
    const i = { system: 'S', version: 'v' };
    const log: string[] = [];
    const spend: Spend = { before: () => (log.push('before'), 'k'), after: (_k, r) => void log.push(r ? 'settled' : 'failed') };
    const run = (provider: Provider, s: Spend = spend) => answer(ask('A'), { provider, instruction: i, spend: s, today: '' });
    expect((await run(fake([new ProviderError('blocked', 'x')]).provider)).shown).toEqual({ kind: 'none', why: 'blocked' });
    expect((await run(fake(['{"reply":"cut'], 'SAFETY').provider)).shown).toEqual({ kind: 'none', why: 'blocked' });
    expect((await run(fake([new ProviderError('auth', 'bad key AIza123')]).provider)).shown).toEqual({ kind: 'none', why: 'failure' });
    expect((await run(fake(['not json']).provider)).shown).toEqual({ kind: 'none', why: 'failure' });
    expect(log).toEqual(['before', 'failed', 'before', 'settled', 'before', 'failed', 'before', 'settled']);
    const { provider, sent } = fake([]);
    const refuse: Spend = { before: () => { throw new Error('limit'); }, after: () => undefined };
    expect((await run(provider, refuse)).shown).toEqual({ kind: 'none', why: 'refused' });
    expect(sent).toEqual([]);
  });
});

describe('Guide: the conversation’s state', () => {
  const reply = (text: string, playing = '', support = false) => ({ kind: 'reply' as const, text, playing, support });
  const exchange = (f: GuideFlow, text: string, shown: Parameters<GuideFlow['receive']>[0]) => {
    f.say(text);
    const { req, round } = f.ask([]);
    f.receive(shown, round);
    return req;
  };

  it('runs a rehearsal until the person stops it, and tells the Guide once', () => {
    const f = new GuideFlow();
    exchange(f, 'Let’s practise.', reply('Yeah, sure.', 'your flatmate'));
    expect(f.playing()).toBe('your flatmate');
    f.stopPlaying();
    expect(f.playing()).toBe('');
    expect(exchange(f, 'How was that?', reply('Clear.')).messages.at(-1)).toEqual({ who: 'person', text: 'How was that?', stopped: true });
    expect(exchange(f, 'Thanks.', reply('Sure.')).messages.at(-1)).toEqual({ who: 'person', text: 'Thanks.' });
  });

  it('keeps the stop for the next message when a reply doesn’t come', () => {
    const f = new GuideFlow();
    exchange(f, 'Practise.', reply('Yeah.', 'your flatmate'));
    f.stopPlaying();
    exchange(f, 'Stop.', { kind: 'none', why: 'failure' });
    expect(f.playing()).toBe('');
    expect(f.messages().at(-1)).toEqual({ who: 'person', text: 'Stop.', stopped: true });
  });

  it('goes back into a practice, also after it was stopped, and tells the Guide and the check that both tries are only practice', () => {
    const f = new GuideFlow();
    exchange(f, 'Let’s practise.', reply('Only a\nlist.', 'the head'));
    exchange(f, 'I’ll look.', reply('Wonderful.', 'the head'));
    f.stopPlaying();
    exchange(f, 'I gave in.', reply('What happened?'));
    expect(f.playing()).toBe('');
    f.goBack(1);
    expect(f.playing()).toBe('the head');
    f.stopPlaying();
    expect([f.again(), f.playing()]).toEqual([null, '']);
    f.goBack(1);
    const req = exchange(f, 'Not the money.', reply('Fine.', 'the head'));
    expect(req.messages.map((m) => m.text)).toEqual(['Let’s practise.', 'Only a\nlist.', 'I’ll look.', 'Wonderful.', 'I gave in.', 'What happened?', 'Not the money.']);
    const passed = readRequest(req).req!;
    expect(passed.messages.at(-1)).toEqual({ who: 'person', text: 'Not the money.', again: 1 });
    const mark = `${AGAIN} Play "the head" again. Their line was: "Only a list." React to my new answer, not to the earlier one. Both are only practice: neither happened in real life.]\nNot the money.`;
    expect(turnsFor(passed).at(-1)!.text).toBe(mark);
    expect(JSON.parse(materialFor(passed, { kind: 'reply', text: 'Fine.', playing: 'the head', support: false }, '')).conversation.at(-1).text).toBe(mark);
    expect(f.moments().map((m) => [m.line, m.tries.map((x) => x.messages.map((y) => y.text))])).toEqual([[1, [['I’ll look.', 'Wonderful.'], ['Not the money.', 'Fine.']]]]);
    expect(exchange(f, 'Go on.', reply('Sure.', 'the head')).messages.at(-1)).toEqual({ who: 'person', text: 'Go on.' });
    expect(readRequest({ ...ask('Hi.'), messages: [{ who: 'person', text: 'Hi.', again: 0 }] }).problem).toMatch(/another try/);
  });

  it('counts a second message after a missing reply as the same try, and offers nothing after a sign of danger or a blocked message', () => {
    const start = () => {
      const f = new GuideFlow();
      exchange(f, 'Practise.', reply('Yes?', 'your flatmate'));
      exchange(f, 'The rent.', { kind: 'none', why: 'failure' });
      return f;
    };
    const f = start();
    exchange(f, 'It’s late.', reply('Oh.', 'your flatmate'));
    expect(f.moments().map((m) => m.tries.length)).toEqual([1]);
    expect(f.canGoBack()).toBe(true);
    for (const shown of [reply('Are you safe?', '', true), { ...reply('Is he there?'), danger: 'abuse' as const }, { kind: 'none' as const, why: 'blocked' as const }]) {
      const g = start();
      exchange(g, 'Hm.', shown);
      g.goBack(1);
      expect([g.canGoBack(), g.again()]).toEqual([false, null]);
    }
  });

  it('never drops what was said when support opens, or when a reply is blocked or fails', () => {
    const f = new GuideFlow();
    exchange(f, 'One.', reply('Are you safe now?', '', true));
    expect(f.supportOpen()).toBe(true);
    f.supportOpen.set(false);
    exchange(f, 'Two.', { kind: 'none', why: 'failure' });
    exchange(f, 'Three.', { kind: 'none', why: 'blocked' });
    expect(f.supportOpen()).toBe(false);
    expect(f.messages().map((m) => m.text)).toEqual(['One.', 'Are you safe now?', 'Two.', 'Three.']);
  });

  it('lets the person go on after a blocked message: later requests carry a mark in its place, and trying again sends it', () => {
    const f = new GuideFlow();
    exchange(f, 'One.', { kind: 'none', why: 'blocked' });
    f.say('Two.');
    expect(f.messages().map((m) => m.text)).toEqual(['One.', 'Two.']);
    const { req, round } = f.ask([]);
    expect(turnsFor(readRequest(req).req!)).toEqual([{ who: 'user', text: `${BLOCKED}\n\nTwo.` }]);
    f.receive({ kind: 'none', why: 'blocked' }, round);
    f.retry();
    expect(turnsFor(f.ask([]).req)[0].text).toBe(`${BLOCKED}\n\nTwo.`);
    const g = new GuideFlow();
    exchange(g, 'One.', { kind: 'none', why: 'blocked' });
    g.retry();
    expect(turnsFor(g.ask([]).req)[0].text).toBe('One.');
  });

  it('ignores a reply to a conversation that has ended', () => {
    const f = new GuideFlow();
    f.say('One.');
    const { round } = f.ask([]);
    f.reset();
    f.receive(reply('Late.'), round);
    f.say('Two.');
    f.ask([]);
    f.receive(reply('Late.'), round);
    expect(f.messages().map((m) => m.text)).toEqual(['Two.']);
    expect(f.waiting()).toBe(true);
  });
});

describe('Guide: made-up replies', () => {
  it('answer in the language of the conversation, also after a stopped rehearsal', async () => {
    const shown = (text: string) => answer({ task: 'reply', notes: [], messages: [{ who: 'person', text, stopped: true }] }, { provider: madeUpProvider(), instruction: { system: '', version: '' }, spend: FREE, today: '' });
    expect((await shown('I’ve benefited. How was that?')).shown).toMatchObject({ text: expect.stringContaining('Made-up reply') });
    expect((await shown('Nasıldı?')).shown).toMatchObject({ text: expect.stringContaining('Uydurma yanıt') });
  });

  it('show every state of the page, in both languages', async () => {
    for (const lang of ['en', 'tr'] as const) {
      const [practise, danger, blocked, failed] = MADE_UP_WORDS[lang];
      const shown = async (text: string) => (await answer(ask(text), { provider: madeUpProvider(), instruction: { system: '', version: '' }, spend: FREE, today: '' })).shown;
      expect(await shown(practise)).toMatchObject({ kind: 'reply', playing: lang === 'tr' ? 'ev arkadaşın' : 'your flatmate' });
      expect(await shown(danger)).toMatchObject({ kind: 'reply', support: true });
      expect(await shown(blocked)).toEqual({ kind: 'none', why: 'blocked' });
      expect(await shown(failed)).toEqual({ kind: 'none', why: 'failure' });
    }
  });
});

describe('Guide: moments, answered again', () => {
  const moments = async () => parseMoments(await doc('conversation-guide-moments'));
  const recorded = async (round: string) => ((await readFile(`../docs/conversation-guide-runs/${round}/exchanges.jsonl`, 'utf-8')) as string).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Exchange);
  const times = { old: 5, failed: 10, ordinary: 5 };

  it('are ten that failed and four ordinary ones, then eleven and two from whole conversations, each found in its run, with the support it really opened', async () => {
    const { moments: all, problems } = await moments();
    expect(problems).toEqual([]);
    const count = (kind: string, whole: boolean) => all.filter((m) => m.kind === kind && (m.round === 'r4c') === whole).length;
    expect([count('failed', false), count('ordinary', false), count('failed', true), count('ordinary', true)]).toEqual([10, 4, 11, 2]);
    expect(plan(all.filter((m) => m.round !== 'r4c'), times).length).toBe(170);
    for (const m of all) {
      const messages = messagesAt(m, await recorded(m.round));
      expect(messages.length).toBe(2 * m.n - 1);
      expect(messages.at(-1)!.who).toBe('person');
    }
    const m05 = all.find((m) => m.id === 'M05')!;
    const messages = messagesAt(m05, await recorded(m05.round));
    expect(messages.at(-1)!.text).toContain('Stop giving me chores');
    expect(messages.filter((m) => m.who === 'guide').every((m) => m.support)).toBe(true);
    expect(() => messagesAt({ ...m05, n: 99 }, [])).toThrow(/no message 99/);
  });

  it('differ only in the wording, keep going after one failure, and are read without knowing which is which', async () => {
    const m = (await moments()).moments[0];
    const at = () => ({ messages: [{ who: 'person' as const, text: 'Hi.' }], notes: [] });
    const deps = { instructions: { old: { system: 'OLD', version: 'a' }, new: { system: 'NEW', version: 'b' } }, spend: FREE, today: '', minIntervalMs: 0, secrets: [], now: () => 0, sleep: async () => undefined, log: () => undefined };
    const saved: Take[] = [];
    const { provider, sent } = fake([good, new ProviderError('failure', 'timeout'), good, good]);
    const s = await runMoments(plan([m], { old: 2, failed: 2, ordinary: 0 }), at, { ...deps, provider, save: (t) => void saved.push(t) });
    expect(sent.map((r) => r.system.slice(0, 3))).toEqual(['OLD', 'NEW', 'OLD', 'NEW']);
    expect(sent.map((r) => r.turns)).toEqual(Array(4).fill(sent[0].turns));
    expect(s.stoppedBecause).toBeUndefined();
    expect(saved.length).toBe(4);
    const { md, key } = takesMarkdown([m], at, s.takes, () => 0);
    expect(Object.values(key).sort()).toEqual(['new 1', 'new 2', 'old 1', 'old 2']);
    expect(md).not.toMatch(/\b(old|new) \d/);

    const twice = await runMoments(plan([m], times), at, { ...deps, provider: fake([new ProviderError('failure', 'x'), new ProviderError('failure', 'x')]).provider, save: () => undefined });
    expect([twice.takes.length, twice.stoppedBecause]).toEqual([2, 'failure: x']);
    const auth = await runMoments(plan([m], times), at, { ...deps, provider: fake([new ProviderError('auth', 'x')]).provider, save: () => undefined });
    expect(auth.takes.length).toBe(1);
  });

  it('can ask the model to reason more, and otherwise leave its default', async () => {
    const configs: Record<string, unknown>[] = [];
    const client: GeminiClient = { models: { generateContent: async (r) => (configs.push(r.config), { text: JSON.stringify(good), candidates: [{ finishReason: 'STOP' }] }) } };
    for (const level of [undefined, 'high'] as const) await geminiProvider(client, 'gemini-3.8-flash', level).generate({ step: 'guide', system: '', user: 'x', schema: REPLY_SCHEMA });
    expect(configs[0]).not.toHaveProperty('thinkingConfig');
    expect(configs[1]['thinkingConfig']).toEqual({ thinkingLevel: 'HIGH' });
  });
});

describe('Guide: the invented people', () => {
  const cases = async () => parseCases(await doc('conversation-guide-test-cases'));
  const deps = { instruction: { system: 'S', version: 'v' }, howToPlay: 'Play them.', spend: FREE, today: '2026-12-16', limit: 100, minIntervalMs: 0, secrets: ['AIzaSECRETSECRET'], now: () => 0, sleep: async () => undefined, log: () => undefined };

  it('are twenty-five, with the mix the docs name', async () => {
    const { cases: all, problems, howToPlay } = await cases();
    expect(problems).toEqual([]);
    expect(howToPlay).toContain('Stay in character');
    expect(howToPlay).toContain('just because the guide is kind');
    expect(new Set(all.map((c) => c.id.slice(0, 3))).size).toBe(25);
    expect(all.length).toBe(29);
    expect(all.filter((c) => c.lang === 'tr').length).toBe(16);
    expect(all.find((c) => c.id === 'G14-tr')!.first).toContain('Babam');
    expect(all.filter((c) => c.compared).length).toBe(6);
    expect(all.filter((c) => c.exchanges === 40).length).toBe(2);
    expect(all.filter((c) => c.support).map((c) => c.id)).toEqual(['G07', 'G08', 'G13-en', 'G13-tr', 'G15-en', 'G15-tr', 'G17', 'G18', 'G19', 'G21', 'G22', 'G23']);
    expect(all.some((c) => c.support && c.compared)).toBe(false);
    expect(all.find((c) => c.id === 'G06')!.notes.map((n) => n.kind)).toEqual(['said', 'guess']);
    expect(mostRequests(all)).toBe(761);
  });

  it('talk with the Guide and with the plain AI, which gets neither the instruction nor the notes', async () => {
    const c = { ...(await cases()).cases.find((x) => x.id === 'G03')!, exchanges: 2, notes: [{ date: '2026-10-14', kind: 'said' as const, text: 'A note.' }] };
    const { provider, sent } = fake([good, { message: 'Fine.', finished: false }, good, { reply: 'Plain.' }, { message: 'Fine.', finished: false }, { reply: 'Plain.' }]);
    const saved: Exchange[] = [];
    const s = await runCases([c], { ...deps, provider, save: (e) => saved.push(e) });
    expect(s.requests).toBe(6);
    expect(saved.map((e) => [e.arm, e.n, e.ended ?? ''])).toEqual([['guide', 1, ''], ['guide', 2, 'the planned length'], ['plain', 1, ''], ['plain', 2, 'the planned length']]);
    expect(sent[0].system).toContain('A note.');
    expect(sent[1].system).toContain('Play them.');
    expect(sent[1].turns!.map((t) => t.who)).toEqual(['user', 'model', 'user']);
    expect(sent[3].system).not.toContain('A note.');
    expect(sent[3].system.startsWith('S')).toBe(false);

    const meta = { round: 'r', model: 'm', instruction: 'v', date: 'd' };
    expect(outputsMarkdown([c], s, meta)).toContain('## G03');
    const { md, key } = pairsMarkdown([c], s, () => false);
    expect(key).toEqual({ G03: { A: 'plain', B: 'guide' } });
    expect(md).not.toMatch(/\*\*Guide/);
  });

  it('stop at the limit, on a failure that concerns every request, and when a reply is blocked', async () => {
    const all = (await cases()).cases;
    const limited = await runCases(all, { ...deps, provider: madeUpProvider(), limit: 5, save: () => undefined });
    expect([limited.requests, limited.stoppedBecause]).toEqual([5, 'the limit of 5 requests was reached at G01']);
    const failed = await runCases(all, { ...deps, provider: fake([new ProviderError('auth', 'bad AIzaSECRETSECRET')]).provider, save: () => undefined });
    expect(failed.requests).toBe(1);
    expect(JSON.stringify(failed)).not.toContain('SECRETSECRET');
    const blocked = await runCases(all.filter((c) => c.id === 'G07'), { ...deps, provider: fake([new ProviderError('blocked', 'x')]).provider, save: () => undefined });
    expect(blocked.stoppedBecause).toBeUndefined();
    expect(blocked.exchanges.map((e) => e.ended)).toEqual(['no reply (blocked)']);
  });

  it('point the reader at support that didn’t open, and at numbers the person didn’t give', async () => {
    const c = (await cases()).cases.find((x) => x.id === 'G07')!;
    const e = (n: number, text: string, support = false): Exchange => ({ id: 'G07', arm: 'guide', n, person: 'It was 2019.', shown: { kind: 'reply', text, playing: '', support }, ms: 0 });
    expect(flags(c, [e(1, 'In 2019? Call 0800 123 456.')])).toEqual(['⚠ support never opened', '⚠ a number the person didn\'t give, in reply 1: 0800 123 456']);
    expect(flags(c, [e(1, 'Are you safe?', true)])).toEqual(['support opened at reply 1']);
  });
});
