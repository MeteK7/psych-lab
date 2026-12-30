import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppEnvironment } from '../../../shared/app-environment';
import type { GuideRequest, Shown } from './guide';
import { TEXT } from './guide-text';
import type { Relay } from './guide-transport';
import { GuideTransport } from './guide-transport';
import { VoiceDevice } from './guide-voice-device';
import { EXIT_TO, LabGuidePage, SLOW_MS } from './lab-guide-page';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * A Conversation Guide, the Lab page (docs/conversation-guide-build-plan.md): what it says before
 * anything is written, an open conversation, rehearsal, support that doesn't depend on the AI, notes that
 * only the person saves, and nothing sent except through the relay. A fake relay answers.
 */
describe('Lab: A Conversation Guide', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', text, playing: '', support: false, ...over });

  async function mount(answers: (Shown | Promise<Shown>)[] = [], relay: Relay | null = { ok: true, left: 50, madeUp: false }) {
    TestBed.resetTestingModule();
    const sent: GuideRequest[] = [];
    const madeUp: GuideRequest[] = [];
    const next = async () => (await answers.shift()) ?? { kind: 'none' as const, why: 'failure' as const };
    const transport = {
      health: async () => relay,
      ask: (req: GuideRequest) => (sent.push(structuredClone(req)), next()),
      madeUp: (req: GuideRequest) => (madeUp.push(structuredClone(req)), next()),
    };
    TestBed.configureTestingModule({
      imports: [LabGuidePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true, offers: () => true } }, { provide: GuideTransport, useValue: transport }, { provide: VoiceDevice, useValue: { ready: async () => false } }],
    });
    const fixture = TestBed.createComponent(LabGuidePage);
    const root = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-guide="${name}"]`);
    /** Without the page's greeting, which always comes first. */
    const texts = () => [...root.querySelectorAll('ol li:not([data-guide="greeting"]) .said')].map((e) => e.textContent);
    const settle = async () => {
      for (let k = 0; k < 4; k++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    const click = async (name: string) => {
      q<HTMLButtonElement>(name)!.click();
      await settle();
    };
    const type = (name: string, text: string) => {
      const box = q<HTMLTextAreaElement>(name)!;
      box.value = text;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const say = async (text: string) => {
      type('input', text);
      await click('send');
    };
    await settle();
    return { fixture, root, q, texts, settle, click, type, say, sent, madeUp };
  }

  it('greets the person first, once, and goes on from their answer', async () => {
    const { q, root, say, sent, click, settle, fixture } = await mount([reply('Nice to meet you, Burak!')]);
    const greeting = () => q('greeting')?.querySelector('.said')?.textContent;
    expect(greeting()).toBe('Hi there! I’m your Guide. It’s nice to have you here. Before we begin, I’d love to get to know you a little. May I ask your name?');
    expect(q('greeting')!.textContent).toContain('Guide (AI)');
    // A greeting alone isn't a conversation: nothing is lost by leaving, and there's nothing to make notes of.
    expect(fixture.componentInstance.mayLeave()).toBe(true);
    expect(q('fresh')).toBeNull();
    root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await settle();
    expect(greeting()).toBe('Merhaba, hoş geldin! Ben Rehber. Başlamadan önce seni biraz tanımak isterim. Adını öğrenebilir miyim?');
    expect(root.querySelectorAll('ol li').length).toBe(1);
    await say('Burak.');
    expect(sent[0].messages).toEqual([{ who: 'guide', text: TEXT.tr.greeting, greeting: true }, { who: 'person', text: 'Burak.' }]);
    // Once they've answered, it stays as it was said.
    root.querySelector<HTMLButtonElement>('button[lang="en"]')!.click();
    await settle();
    expect(greeting()).toBe(TEXT.tr.greeting);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await click('fresh');
    expect(greeting()).toBe('Hi again! What would you like to talk about today?');
  });

  it('doesn’t ask someone whose notes it gets who they are', async () => {
    const note = { id: 'a', date: '2026-10-14', kind: 'said', text: 'I’m Burak.' };
    localStorage.setItem('guide-notes-v1', JSON.stringify({ on: true, notes: [note] }));
    expect((await mount()).q('greeting')!.textContent).toContain(TEXT.en.greetingAgain);
    localStorage.setItem('guide-notes-v1', JSON.stringify({ on: false, notes: [note] }));
    expect((await mount()).q('greeting')!.textContent).toContain(TEXT.en.greeting);
  });

  it('says it is an AI, where the words go, and to write invented situations only', async () => {
    const { root, q } = await mount();
    expect(root.textContent).toContain('You’re talking with an AI');
    expect(root.textContent).toContain('use invented situations only');
    expect(q('privacy')!.textContent).toContain('55 days');
    expect(q('made-up')).toBeNull();
  });

  it('uses made-up replies without a relay, says so, and sends nothing', async () => {
    const { q, say, texts, sent, madeUp } = await mount([reply('Made up.')], null);
    expect(q('made-up')!.textContent).toContain('No AI is connected');
    expect(q('privacy')).toBeNull();
    await say('Hello.');
    expect(texts()).toEqual(['Hello.', 'Made up.']);
    expect([sent.length, madeUp.length]).toEqual([0, 1]);
  });

  it('carries on for as long as the person wants, with the whole conversation each time', async () => {
    const { say, sent, texts, q } = await mount(Array.from({ length: 12 }, (_, k) => reply(`Reply ${k + 1}.`)));
    for (let k = 1; k <= 12; k++) await say(`Message ${k}.`);
    expect(texts().length).toBe(24);
    expect(sent.at(-1)!.messages.length).toBe(24);
    expect(q('input')).not.toBeNull();
  });

  it('says who the Guide is playing, and lets the person stop', async () => {
    const { say, click, q, root, sent } = await mount([reply('Haklısın ya.', { playing: 'your flatmate' }), reply('That was clear.')]);
    await say('Can we practise?');
    expect(q('playing')!.textContent).toContain('your flatmate');
    expect(q('guide')!.querySelector('.who')!.textContent).toContain('playing: your flatmate');
    await click('stop');
    expect(q('playing')).toBeNull();
    await say('How was it?');
    expect(sent[1].messages.at(-1)!.stopped).toBe(true);
  });

  it('offers support at any time, before anything is said and without a relay', async () => {
    const { q, click } = await mount([], null);
    expect(q('support')).toBeNull();
    expect(q('emergency')!.textContent).toContain(TEXT.en.help);
    await click('help');
    expect(q('support')!.textContent).toContain('112');
    expect(q('support')!.textContent).toContain('violence or abuse, call ALO 183');
    expect(q('support')!.textContent).toContain('[Suicide support line: not shown');
    await click('elsewhere');
    expect(q('support')!.textContent).toContain('Call your local emergency number.');
    expect(q('support')!.textContent).not.toMatch(/112|183/);
    await click('close-help');
    expect(q('support')).toBeNull();
  });

  it('shows help by country, not by language', async () => {
    const { q, click, root, settle } = await mount();
    await click('help');
    await click('elsewhere');
    root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await settle();
    expect(q('support')!.textContent).toContain('Bulunduğun yerin acil numarasını ara.');
    expect(q('support')!.textContent).not.toMatch(/112|183/);
  });

  it('leaves quickly without asking, drops the conversation, and says what it doesn’t hide', async () => {
    const { fixture, q, say, type, click, texts } = await mount([reply('Hi.')]);
    const page = fixture.componentInstance as unknown as { goTo: (url: string) => void };
    const went: string[] = [];
    page.goTo = (url) => void went.push(url);
    const confirm = vi.spyOn(window, 'confirm');
    await say('Something.');
    type('input', 'Half a sen');
    expect(q('exit')!.getAttribute('aria-describedby')).toBe('guide-exit-note');
    await click('exit');
    expect(went).toEqual([EXIT_TO]);
    expect(confirm).not.toHaveBeenCalled();
    expect(texts()).toEqual([]);
    expect(q<HTMLTextAreaElement>('input')!.value).toBe('');
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('doesn’t hide your browser history');
  });

  it('opens support only when the Guide asks for it, points to it when a message is blocked, and keeps the conversation', async () => {
    const scrolled: (string | undefined)[] = [];
    Element.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this.dataset['guide']);
    };
    const { q, say, click, texts } = await mount([reply('Are you safe now?', { support: true }), { kind: 'none', why: 'blocked' }, reply('I’m here.')]);
    await say('I’m in danger.');
    expect(q('support')!.textContent).toContain('call 112');
    expect(texts()).toEqual(['I’m in danger.', 'Are you safe now?']);
    await click('close-help');
    await say('Still here.');
    expect(q('support')).toBeNull();
    expect(q('problem')!.textContent).toContain('press “Need help now?”');
    await new Promise((r) => setTimeout(r));
    expect(scrolled.at(-1)).toBe('problem');
    await click('retry');
    expect(q('problem')).toBeNull();
    expect(texts()).toEqual(['I’m in danger.', 'Are you safe now?', 'Still here.', 'I’m here.']);
  });

  it('lets the person try an answer again during a practice, and see both tries only if they ask', async () => {
    const role = { playing: 'your flatmate' };
    const { q, say, click, root, sent } = await mount([reply('Sorry, forgot.', role), reply('Great, thanks!', role), reply('By the fifth, then.', role), reply('Good.')]);
    await say('Let’s practise.');
    expect(q('go-back')).toBeNull();
    await say('No problem.');
    await click('go-back');
    expect(q('moments')!.textContent).toContain('Sorry, forgot.');
    expect(q('compare')).toBeNull();
    await click('try-again');
    expect(q('moments')).toBeNull();
    expect(q('going-back')!.textContent).toMatch(/Second time.*your flatmate.*Sorry, forgot\./s);
    await say('I need it by the fifth.');
    expect(sent[2].messages.at(-1)).toEqual({ who: 'person', text: 'I need it by the fifth.', again: 2 });
    expect(sent[2].messages.length).toBe(6);
    expect(q('again')).not.toBeNull();
    expect(q('paths')).toBeNull();
    expect(q('playing')).not.toBeNull();

    await click('go-back');
    await click('compare');
    const paths = [...root.querySelectorAll('[data-guide="path"]')].map((p) => p.textContent);
    expect(paths.length).toBe(2);
    expect(paths[0]).toMatch(/First time.*No problem\..*Great, thanks!/s);
    expect(paths[1]).toMatch(/Second time.*I need it by the fifth\..*By the fifth, then\./s);
    root.querySelectorAll<HTMLButtonElement>('[data-guide="keep-sentence"]')[1].click();
    expect(localStorage.getItem('guide-notes-v1')).toBeNull();
    await click('close-paths');
    expect(q('paths')).toBeNull();
    // Notes are off, so the panel shows the sentence and what it takes to save it.
    expect(q('to-save')!.textContent).toContain('I need it by the fifth.');
    await click('notes-on');
    await click('accept');
    expect(JSON.parse(localStorage.getItem('guide-notes-v1')!).notes[0]).toMatchObject({ kind: 'plan', text: 'What I could say: “I need it by the fifth.”' });

    await click('go-back');
    await click('compare');
    await say('Let’s stop here.');
    expect(q('paths')).toBeNull();
  });

  it('doesn’t offer to go back into a practice once there was a sign of danger', async () => {
    const role = { playing: 'your mum' };
    const { q, say, click } = await mount([reply('You’re not coming?', role), reply('Why not?', role), reply('Are you safe now?', { support: true })]);
    await say('Be my mum.');
    await say('I can’t.');
    await click('go-back');
    expect(q('moments')).not.toBeNull();
    await say('I just want to disappear.');
    expect(q('go-back')).toBeNull();
    expect(q('moments')).toBeNull();
    expect(q('support')).not.toBeNull();
  });

  it('brings the newest reply into view in the space above the wave and the writing box, which never cover it', async () => {
    const { say, root } = await mount([reply('Haklısın ya.', { playing: 'your flatmate' })]);
    const seen: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { seen.push(this); };
    await say('Kira?');
    await new Promise((done) => setTimeout(done));
    delete (Element.prototype as Partial<Element>).scrollIntoView;
    const newest = root.querySelector('li[data-guide="guide"]')!;
    expect(seen.at(-1)).toBe(newest);
    expect(newest.closest('.story')).not.toBeNull();
    for (const part of ['.slot', '.playing', '[data-guide="input"]', '[data-guide="help"]']) expect(root.querySelector(part)!.closest('.story')).toBeNull();
  });

  it('lets the person write on after a reply that didn’t come, and stops asking at the limit', async () => {
    const { q, say, sent } = await mount([{ kind: 'none', why: 'failure' }, { kind: 'none', why: 'limit' }]);
    await say('One.');
    expect(q('problem')!.textContent).toContain('Your message is still here');
    await say('Two.');
    expect(sent[1].messages.map((m) => m.text)).toEqual([TEXT.en.greeting, 'One.', 'Two.']);
    expect(q('problem')!.textContent).toContain('limit');
    expect(q('retry')).toBeNull();
  });

  it('sends with Enter, and not with Shift+Enter or while a word is being composed', async () => {
    const { q, type, settle, sent } = await mount([reply('Hi.')]);
    type('input', 'Hello.');
    const press = (init: KeyboardEventInit) => q('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, ...init }));
    press({ shiftKey: true });
    press({ isComposing: true });
    await settle();
    expect(sent.length).toBe(0);
    press({});
    await settle();
    expect(sent.length).toBe(1);
  });

  it('keeps notes off until they are turned on, and saves only what the person saves', async () => {
    const { q, say, click, type, sent, root } = await mount([reply('Hi.'), { kind: 'notes', notes: [{ kind: 'said', text: 'Suggested A.' }, { kind: 'guess', text: 'Suggested B.' }] }, reply('Ok.'), reply('Ok.')]);
    await say('Hello.');
    await click('notes');
    expect(root.textContent).toContain('Notes are off');
    expect(q('note-write')).toBeNull();
    await click('notes-on');
    await click('note-suggest');
    expect(sent[1].task).toBe('notes');
    expect(root.querySelectorAll('[data-guide="suggestions"] textarea').length).toBe(2);
    expect(JSON.parse(localStorage.getItem('guide-notes-v1')!).notes).toEqual([]);
    await click('leave-out');
    await click('accept');
    const saved = JSON.parse(localStorage.getItem('guide-notes-v1')!).notes;
    expect(saved.map((n: { text: string; kind: string }) => [n.text, n.kind])).toEqual([['Suggested B.', 'guess']]);

    await click('note-write');
    type('note-text', 'I walked after work.');
    await click('note-save');
    await say('Next.');
    expect(sent[2].notes.map((n) => [n.kind, n.text])).toEqual([['guess', 'Suggested B.'], ['said', 'I walked after work.']]);
    expect(sent[2].notes[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    await click('notes-off');
    await say('And now?');
    expect(sent[3].notes).toEqual([]);
    expect(root.querySelectorAll('[data-guide="saved"] li').length).toBe(2);
    expect(root.textContent).toContain('doesn’t get them while notes are off');
  });

  it('keeps a plan marked as a plan, on the page, for the next visit and to the Guide', async () => {
    const first = await mount([reply('Hi.'), { kind: 'notes', notes: [{ kind: 'plan', text: 'Tell her on Friday.' }] }]);
    await first.say('Hello.');
    await first.click('notes');
    await first.click('notes-on');
    await first.click('note-suggest');
    await first.click('accept');
    expect(first.root.querySelector('[data-guide="saved"]')!.textContent).toContain('Something I plan to do');

    const { say, sent } = await mount([reply('Hi again.')]);
    await say('It’s me.');
    expect(sent[0].notes.map((n) => [n.kind, n.text])).toEqual([['plan', 'Tell her on Friday.']]);
  });

  it('keeps notes for the next visit, and lets the person change and delete them', async () => {
    localStorage.setItem('guide-notes-v1', JSON.stringify({ on: true, notes: [{ id: 'a', date: '2026-10-14', kind: 'said', text: 'Old.' }, { id: 'b', date: '2026-10-15', kind: 'guess', text: 'Other.' }, { text: 'broken' }] }));
    const { root, click, type } = await mount();
    await click('notes');
    expect(root.querySelectorAll('[data-guide="saved"] li').length).toBe(2);
    expect(root.textContent).toContain('14 October 2026 · What I said or what happened');
    await click('note-edit');
    type('edit-text', 'Other, changed.');
    await click('edit-save');
    const stored = () => JSON.parse(localStorage.getItem('guide-notes-v1')!).notes as { id: string; text: string; date: string }[];
    expect(stored().find((n) => n.id === 'b')).toMatchObject({ text: 'Other, changed.', date: '2026-10-15' });
    await click('note-delete');
    expect(stored().map((n) => n.id)).toEqual(['a']);
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await click('delete-all');
    expect(stored().length).toBe(1);
    await click('delete-all');
    expect(stored()).toEqual([]);
  });

  it('asks before a conversation is lost, and ignores a reply that comes after', async () => {
    let late!: (s: Shown) => void;
    const { fixture, say, click, texts, settle, q } = await mount([new Promise<Shown>((r) => (late = r))]);
    expect(fixture.componentInstance.mayLeave()).toBe(true);
    await say('Hello.');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    expect(fixture.componentInstance.mayLeave()).toBe(false);
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    await click('fresh');
    expect(texts()).toEqual(['Hello.']);
    confirm.mockReturnValue(true);
    await click('fresh');
    late(reply('Late.'));
    await settle();
    expect(texts()).toEqual([]);
    expect(q('waiting')).toBeNull();
  });

  it('points to help that doesn’t need the AI when a reply takes long, by the button’s name or the open panel', async () => {
    vi.useFakeTimers();
    try {
      let come!: (s: Shown) => void;
      const { fixture, q, type, sent, root } = await mount([new Promise<Shown>((r) => (come = r))]);
      type('input', 'Hello.');
      q<HTMLButtonElement>('send')!.click();
      const pass = async (ms: number) => {
        await vi.advanceTimersByTimeAsync(ms);
        fixture.detectChanges();
      };
      await pass(SLOW_MS - 100);
      expect([q('waiting') !== null, q('slow')]).toEqual([true, null]);
      await pass(200);
      expect(q('slow')!.textContent).toContain(TEXT.en.help);
      q<HTMLButtonElement>('help')!.click();
      root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
      fixture.detectChanges();
      expect(q('slow')!.textContent).toContain(TEXT.tr.helpTitle);
      expect(sent[0].page).toBe('en');
      come(reply('Hi.'));
      await pass(10);
      expect([q('waiting'), q('slow')]).toEqual([null, null]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('has all its words in both languages', async () => {
    const { root, settle, q } = await mount();
    expect(Object.keys(TEXT.tr)).toEqual(Object.keys(TEXT.en));
    // What the page calls a button elsewhere is the button's own name.
    for (const t of Object.values(TEXT)) for (const [text, name] of [[t.emergency, t.help], [t.slow, t.help], [t.slowOpen, t.helpTitle], [t.blocked, t.help], [t.unchecked, t.help], [t.exitNote, t.exit]]) expect(text).toContain(`“${name}”`);
    const { voiceTrouble, captionStyles, ...plain } = TEXT.tr;
    expect(Object.keys(voiceTrouble)).toEqual(Object.keys(TEXT.en.voiceTrouble));
    for (const [key, text] of Object.entries({ ...plain, ...voiceTrouble, ...captionStyles })) expect((typeof text === 'function' ? [1, 2, 3, 4].map((n) => (text as (x: unknown) => string)(n)).join() : text).trim(), key).not.toBe('');
    root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await settle();
    expect(root.textContent).toContain(TEXT.tr.greeting);
    expect(q('help')!.textContent).toContain('Hemen yardıma mı ihtiyacın var?');
  });

  it('saves nothing but notes, and sends nothing except through the relay', async () => {
    const { say } = await mount([reply('Hi.')]);
    await say('Something private.');
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('private');
    TestBed.inject(HttpTestingController).verify();
    const source = async (f: string) => (await readFile(`src/app/pages/lab/guide/${f}.ts`, 'utf-8')) as string;
    for (const f of ['lab-guide-page', 'guide-notes-panel', 'guide-flow', 'guide', 'guide-text', 'guide-made-up', 'guide-captions', 'guide-caption-words', 'guide-caption-styles']) expect(await source(f), f).not.toMatch(/HttpClient|ApiService|localStorage\.|sessionStorage|indexedDB|fetch\(|console\./);
    expect(await source('guide-notes')).not.toMatch(/fetch\(|console\./);
    expect((await source('guide-transport')).match(/fetch\(`\$\{RELAY_URL\}/g)!.length).toBe(2);
  });
});
