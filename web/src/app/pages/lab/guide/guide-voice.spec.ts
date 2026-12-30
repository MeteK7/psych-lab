import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppEnvironment } from '../../../shared/app-environment';
import type { GuideRequest, Message, Shown } from './guide';
import type { PageLanguage } from './guide-text';
import { TEXT } from './guide-text';
import { GuideTransport } from './guide-transport';
import { languageOfReply, mayListen, sentencesOf } from './guide-voice';
import { VoiceDevice, wavOf } from './guide-voice-device';
import { LabGuidePage } from './lab-guide-page';

/**
 * A Conversation Guide, voice while writing (docs/conversation-guide-voice.md): speaking only fills the writing box,
 * only checked replies can be heard, everything still works without voice, and nothing keeps listening or
 * talking after the person stops or leaves. A fake microphone, loudspeaker and voice program are used.
 */
describe('Lab: A Conversation Guide, voice', () => {
  afterEach(() => vi.restoreAllMocks());

  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', text, playing: '', support: false, ...over });

  /** Something a test finishes by hand. */
  function later<T>() {
    let done!: (v: T) => void;
    let fail!: (e: unknown) => void;
    const promise = new Promise<T>((a, b) => ([done, fail] = [a, b]));
    return { promise, done, fail };
  }

  async function mount(answers: Shown[] = [], over: Partial<Record<keyof VoiceDevice, unknown>> = {}) {
    localStorage.clear();
    TestBed.resetTestingModule();
    const sent: GuideRequest[] = [];
    const did: string[] = [];
    const device = {
      ready: async () => true,
      record: async () => (did.push('microphone on'), { stop: async () => (did.push('microphone off'), new ArrayBuffer(2)), cancel: () => void did.push('thrown away') }),
      hear: async (_: ArrayBuffer, lang: PageLanguage) => (did.push(`hear ${lang}`), 'I went for a walk.'),
      say: async (text: string, lang: PageLanguage) => (did.push(`make ${lang}: ${text}`), new Blob([text])),
      play: async (sound: Blob) => void did.push(`play ${sound.size}`),
      ...over,
    };
    const transport = { health: async () => ({ ok: true, left: 50, madeUp: false }), ask: async (req: GuideRequest) => (sent.push(structuredClone(req)), answers.shift() ?? { kind: 'none', why: 'failure' }) };
    TestBed.configureTestingModule({
      imports: [LabGuidePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true, offers: () => true } }, { provide: GuideTransport, useValue: transport }, { provide: VoiceDevice, useValue: device }],
    });
    const fixture = TestBed.createComponent(LabGuidePage);
    const root = fixture.nativeElement as HTMLElement;
    // The greeting can be listened to again as well: these tests are about the replies.
    const q = <T extends HTMLElement>(name: string) => root.querySelector<T>(`${name === 'listen' ? 'li:not([data-guide="greeting"]) ' : ''}[data-guide="${name}"]`);
    const settle = async () => {
      for (let k = 0; k < 6; k++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    const click = async (name: string) => {
      q<HTMLButtonElement>(name)!.click();
      await settle();
    };
    const type = (text: string) => {
      const box = q<HTMLTextAreaElement>('input')!;
      box.value = text;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const box = () => q<HTMLTextAreaElement>('input')!.value;
    const say = async (text: string) => {
      type(text);
      await click('send');
    };
    await settle();
    await click('mode-write');
    // What happens after the greeting (guide-talk.spec.ts).
    did.length = 0;
    return { fixture, root, q, settle, click, type, box, say, sent, did };
  }

  it('puts what was said after what was already written, asks to read it, and sends nothing by itself', async () => {
    const p = await mount([reply('Good.')]);
    p.type('Yesterday was better.');
    await p.click('speak');
    expect(p.q('done-speaking')).not.toBeNull();
    expect(p.q('seconds')!.textContent).toContain('0 s');
    await p.click('done-speaking');
    expect(p.box()).toBe('Yesterday was better. I went for a walk.');
    expect(p.q('heard')!.textContent).toBe(TEXT.en.heard);
    expect(p.sent).toEqual([]);
    expect(p.did).toEqual(['microphone on', 'microphone off', 'hear en']);
    p.type('Yesterday was better. I went for a long walk.');
    await p.click('send');
    expect(p.sent[0].messages).toEqual([{ who: 'guide', text: TEXT.en.greeting, greeting: true }, { who: 'person', text: 'Yesterday was better. I went for a long walk.' }]);
    expect(p.q('heard')).toBeNull();
  });

  it('listens for the page’s language, as its button says, even when the page changes while they speak', async () => {
    const p = await mount();
    const language = async (l: string) => {
      p.root.querySelector<HTMLButtonElement>(`.lang button[lang="${l}"]`)!.click();
      await p.settle();
    };
    await language('tr');
    expect(p.q('speak')!.textContent).toBe('Türkçe konuş');
    await p.click('speak');
    await language('en');
    await p.click('done-speaking');
    expect(p.did.at(-1)).toBe('hear tr');
  });

  it('throws the recording away when they cancel, also while it is being written down', async () => {
    const heard = later<string>();
    const p = await mount([], { hear: () => heard.promise });
    await p.click('speak');
    await p.click('cancel-speaking');
    expect(p.did).toEqual(['microphone on', 'thrown away']);
    await p.click('speak');
    await p.click('done-speaking');
    expect(p.q('voice-status')!.textContent).toBe(TEXT.en.writingDown);
    await p.click('cancel-speaking');
    heard.done('Too late.');
    await p.settle();
    expect(p.box()).toBe('');
    expect(p.q('speak')).not.toBeNull();
  });

  it('turns the microphone off if they cancel or leave before the browser has allowed it', async () => {
    const allowed = later<unknown>();
    const cancel = vi.fn();
    const p = await mount([], { record: () => allowed.promise });
    await p.click('speak');
    expect(p.q('voice-status')!.textContent).toBe(TEXT.en.allowMic);
    p.fixture.destroy();
    allowed.done({ stop: vi.fn(), cancel });
    await new Promise((r) => setTimeout(r));
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('says what went wrong and leaves typing as it was', async () => {
    const error = (name: string) => Object.assign(new Error(name), { name });
    for (const [over, text] of [
      [{ record: async () => Promise.reject(error('NotAllowedError')) }, TEXT.en.voiceTrouble.refused],
      [{ record: async () => Promise.reject(error('NotFoundError')) }, TEXT.en.voiceTrouble.noMic],
      [{ hear: async () => '' }, TEXT.en.voiceTrouble.nothing],
      [{ hear: async () => Promise.reject(error('Error')) }, TEXT.en.voiceTrouble.failed],
    ] as const) {
      const p = await mount([reply('Hi.')], over);
      p.type('Typed.');
      await p.click('speak');
      if (p.q('done-speaking')) await p.click('done-speaking');
      expect(p.q('voice-status')!.textContent).toBe(text);
      expect(p.box()).toBe('Typed.');
      expect(p.q('heard')).toBeNull();
      await p.click('send');
      expect(p.sent.length).toBe(1);
    }
  });

  it('works as before without the voice program, and finds it when asked to look again', async () => {
    let on = false;
    const p = await mount([reply('Hi.')], { ready: async () => on });
    await p.say('Hello.');
    expect([p.q('speak'), p.q('listen')]).toEqual([null, null]);
    expect(p.q('voice-off')!.textContent).toBe(TEXT.en.voiceOff);
    on = true;
    await p.click('look-again');
    expect(p.q('speak')).not.toBeNull();
    expect(p.q('listen')).not.toBeNull();
  });

  it('reads a reply aloud sentence by sentence, only when asked, making the rest while one plays', async () => {
    const p = await mount([reply('That is one. That is number two!')]);
    await p.say('Hello.');
    expect(p.did).toEqual([]);
    await p.click('listen');
    await p.settle();
    expect(p.did.filter((d) => d.startsWith('make'))).toEqual(['make en: That is one.', 'make en: That is number two!']);
    expect(p.did.filter((d) => d.startsWith('play'))).toEqual(['play 12', 'play 19']);
    expect(p.q('listen')).not.toBeNull();
  });

  it('makes the sentences one at a time and in order, and no more once it is stopped', async () => {
    const making: { text: string; done: (v: Blob) => void }[] = [];
    const p = await mount([reply('One. Two. Three. Four.')], {
      say: (text: string) => new Promise<Blob>((done) => making.push({ text, done })),
      play: (_: Blob, s: AbortSignal) => new Promise<void>((done) => s.addEventListener('abort', () => done())),
    });
    making.length = 0; // the greeting, stopped by the change to writing
    await p.say('Hello.');
    await p.click('listen');
    expect(making.map((m) => m.text)).toEqual(['One.']);
    making[0].done(new Blob());
    await p.settle();
    making[1].done(new Blob());
    await p.settle();
    // "One." is still playing.
    expect(making.map((m) => m.text)).toEqual(['One.', 'Two.', 'Three.']);
    await p.click('stop-listening');
    making[2].done(new Blob());
    await p.settle();
    expect(making.length).toBe(3);
  });

  it('never offers to read a prepared safety message or the person’s own words', async () => {
    const p = await mount([reply('Please call 112.', { prepared: true, danger: 'self', support: true })]);
    await p.say('Hello.');
    expect(p.root.querySelectorAll('ol li').length).toBe(3);
    expect(p.q('listen')).toBeNull();
    expect(mayListen({ who: 'guide', text: 'x' })).toBe(true);
    expect(mayListen({ who: 'guide', text: 'x', prepared: true })).toBe(false);
    expect(mayListen({ who: 'person', text: 'x' })).toBe(false);
  });

  it('stops the sound at once: on Stop, when they speak, start again or leave quickly', async () => {
    for (const how of ['stop-listening', 'speak', 'fresh', 'exit']) {
      let signal!: AbortSignal;
      const p = await mount([reply('One. Two. Three.')], { play: (_: Blob, s: AbortSignal) => ((signal = s), new Promise<void>((done) => s.addEventListener('abort', () => done()))) });
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      (p.fixture.componentInstance as unknown as { goTo: (url: string) => void }).goTo = () => undefined;
      await p.say('Hello.');
      await p.click('listen');
      expect(signal.aborted).toBe(false);
      await p.click(how);
      expect(signal.aborted, how).toBe(true);
      expect(p.q('stop-listening')).toBeNull();
    }
  });

  it('turns the microphone off on “Leave quickly”', async () => {
    const p = await mount();
    (p.fixture.componentInstance as unknown as { goTo: (url: string) => void }).goTo = () => undefined;
    await p.click('speak');
    await p.click('exit');
    expect(p.did).toEqual(['microphone on', 'thrown away']);
  });

  it('says when a reply can’t be read aloud, and keeps the text', async () => {
    const p = await mount([reply('Still here.')], { say: async () => Promise.reject(new Error('no')) });
    await p.say('Hello.');
    await p.click('listen');
    expect(p.q('voice-status')!.textContent).toBe(TEXT.en.voiceTrouble.failed);
    expect(p.root.textContent).toContain('Still here.');
    expect(p.q('listen')).not.toBeNull();
  });

  it('chooses the voice from the reply’s own language, not the page’s', () => {
    const before = (text: string): Message[] => [{ who: 'person', text }];
    expect(languageOfReply('That sounds hard. Did Ayşe say what she wanted?', [])).toBe('en');
    expect(languageOfReply('Bu zor olmalı. Sence ne istedi?', [])).toBe('tr');
    expect(languageOfReply('Peki, sonra ne oldu?', [])).toBe('tr');
    expect(languageOfReply('Tamam.', before('Çok yoruldum.'))).toBe('tr');
    expect(languageOfReply('Okay.', before('Hello.'))).toBe('en');
  });

  it('splits a reply into sentences and keeps every word', () => {
    const text = 'Bu zor. “Gitme!” dedi mi? Sonra…\n\nSaat 9.30’da ne oldu';
    expect(sentencesOf(text)).toEqual(['Bu zor.', '“Gitme!”', 'dedi mi?', 'Sonra…', 'Saat 9.30’da ne oldu']);
    expect(sentencesOf(text).join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '));
    expect(sentencesOf('…')).toEqual([]);
  });

  it('writes the recording as one channel of 16-bit sound', () => {
    const v = new DataView(wavOf(new Float32Array([0, 1, -2]), 16_000));
    expect([v.byteLength, v.getUint16(22, true), v.getUint32(24, true), v.getUint32(40, true)]).toEqual([50, 1, 16_000, 6]);
    expect([0, 1, 2].map((k) => v.getInt16(44 + k * 2, true))).toEqual([0, 32_767, -32_767]);
  });
});
