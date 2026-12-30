import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { AppEnvironment } from '../../../shared/app-environment';
import type { GuideRequest, Shown } from './guide';
import { GuideRoom } from './guide-room';
import { Ears, PACE, WINDOW } from './guide-ears';
import { mayBeEcho, unfinished } from './guide-talk';
import type { PageLanguage } from './guide-text';
import { TEXT } from './guide-text';
import { GuideTransport } from './guide-transport';
import { piecesOf } from './guide-voice';
import { VoiceDevice } from './guide-voice-device';
import { LabGuidePage } from './lab-guide-page';

/**
 * A Conversation Guide, a spoken conversation (docs/conversation-guide-talking-proposal.md): one press, then
 * turns by themselves. Pauses don't end a turn early, words can be corrected, confirmed or discarded before
 * they're sent, speech is never dropped without a word, and talking stops when someone may be in danger.
 * A fake microphone, loudspeaker, voice program and relay are used.
 */
describe('Lab: A Conversation Guide, talking', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', text, playing: '', support: false, ...over });
  const PIECE = 32;

  async function mount(answers: (Shown | Promise<Shown>)[] = [], heard: (string | Promise<string> | Error)[] = [], over: Record<string, unknown> = {}, greeting = false) {
    localStorage.clear();
    TestBed.resetTestingModule();
    const sent: GuideRequest[] = [];
    const did: string[] = [];
    let mic: ((sound: Float32Array, likely: number) => void) | undefined;
    let lost: (() => void) | undefined;
    let hears: ((piece: Float32Array) => void) | undefined;
    const playing: { text: string; end: () => void; loud: (db: number) => void }[] = [];
    /** 32 ms of a tone this loud, in decibels. */
    const tone = (db: number) => Float32Array.from({ length: WINDOW }, (_, i) => Math.SQRT2 * 10 ** (db / 20) * Math.sin(i * 0.2));
    const device = {
      ready: async () => true,
      listen: async (hear: typeof mic, gone: () => void, loud: typeof hears) => ((mic = hear), (lost = gone), (hears = loud), did.push('mic on'), { stop: () => ((mic = undefined), void did.push('mic off')) }),
      hear: async (_: ArrayBuffer, lang: PageLanguage) => {
        did.push(`hear ${lang}`);
        const next = await (heard.shift() ?? '');
        if (next instanceof Error) throw next;
        return next;
      },
      say: async (text: string) => Object.assign(new Blob([text]), { words: text }),
      play: (sound: Blob & { words: string }, signal: AbortSignal, piece: (sound: Float32Array) => void) =>
        new Promise<void>((done) => {
          did.push(`says: ${sound.words}`);
          playing.push({ text: sound.words, end: done, loud: (db) => piece(tone(db)) });
          signal.addEventListener('abort', () => done());
        }),
      ...over,
    };
    const transport = { health: async () => ({ ok: true, left: 50, madeUp: false }), ask: async (req: GuideRequest) => (sent.push(structuredClone(req)), (await answers.shift()) ?? { kind: 'none', why: 'failure' }) };
    TestBed.configureTestingModule({
      imports: [LabGuidePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true, offers: () => true } }, { provide: GuideTransport, useValue: transport }, { provide: VoiceDevice, useValue: device }],
    });
    const fixture = TestBed.createComponent(LabGuidePage);
    const root = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-guide="${name}"]`);
    const settle = async (ms = 0) => {
      for (let k = 0; k < 6; k++) {
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(k ? 0 : ms);
      }
      fixture.detectChanges();
    };
    const click = async (name: string) => {
      expect(q(name), name).not.toBeNull();
      q<HTMLButtonElement>(name)!.click();
      await settle();
    };
    /** Sound for this long, and how likely it is to be speech. */
    const sound = async (ms: number, likely: number) => {
      for (let k = 0; k < Math.ceil(ms / PIECE); k++) {
        mic?.(new Float32Array(WINDOW), likely);
        await vi.advanceTimersByTimeAsync(PIECE);
      }
      await settle();
    };
    const talk = (ms = 1000) => sound(ms, 0.95);
    const quiet = (ms: number) => sound(ms, 0.02);
    const hint = () => q('talk-hint')?.textContent;
    const words = () => q('words')?.querySelector('.said')?.textContent;
    const key = async (k: string) => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      await settle();
    };
    const said = () => sent.at(-1)?.messages.filter((m) => m.who === 'person').map((m) => m.text);
    /** The person's whole turn, until it's sent. */
    const turn = async () => {
      await talk();
      await quiet(PACE.turn + 100);
      await settle(10_000);
    };
    /** What the wave is told: whose turn it is, how loud the voice is, and the time to correct. */
    const wave = () => {
      const room = fixture.debugElement.query(By.directive(GuideRoom)).componentInstance as GuideRoom;
      return [room.mood(), room.sound()()?.level ?? 0, room.left()];
    };
    await settle();
    if (!greeting) {
      // Most of what follows starts once the greeting has been said.
      playing.shift()?.end();
      did.length = 0;
      await settle();
    }
    return { wave, fixture, root, q, settle, click, talk, quiet, sound, hint, words, key, said, turn, sent, did, playing, lose: () => lost?.(), hears: (db: number) => hears?.(tone(db)) };
  }

  it('speaks first, as one piece, before anything is pressed, and leaves the microphone off', async () => {
    const p = await mount([], [], {}, true);
    expect(p.did).toEqual([`says: ${TEXT.en.greeting}`]);
    expect(p.wave()[0]).toBe('speaking');
    expect(p.q('start-talking')).not.toBeNull();
    await p.key('Escape');
    expect(p.wave()[0]).toBe('start');
    await p.click('ask-first');
    expect(p.did.length).toBe(1);
  });

  it('lets them answer while it’s still speaking, without starting it again', async () => {
    const p = await mount([reply('Nice to meet you.')], ['I’m Burak.'], {}, true);
    await p.click('start-talking');
    expect(p.did.filter((d) => d.startsWith('says'))).toEqual([`says: ${TEXT.en.greeting}`]);
    expect(p.hint()).toBe(TEXT.en.toInterrupt);
    p.playing[0].end();
    await p.settle();
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    await p.turn();
    expect(p.said()).toEqual(['I’m Burak.']);
    expect(p.did.at(-1)).toBe('says: Nice to meet you.');
  });

  it('can be interrupted during the greeting', async () => {
    const p = await mount([reply('What happened?')], ['I had a fight with my mum.'], {}, true);
    await p.click('start-talking');
    await p.turn();
    expect(p.said()).toEqual(['I had a fight with my mum.']);
    expect(p.sent[0].messages[0]).toEqual({ who: 'guide', text: TEXT.en.greeting, greeting: true });
  });

  it('greets at the first press when the browser allows no sound before, without making it again', async () => {
    let allowed = false;
    const made: string[] = [];
    const heard: string[] = [];
    const over = {
      say: async (text: string) => (made.push(text), Object.assign(new Blob([text]), { words: text })),
      play: async (sound: { words: string }) => (allowed ? void heard.push(sound.words) : Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }))),
    };
    const p = await mount([], [], over, true);
    expect([heard, p.q('mode-talk')!.getAttribute('aria-pressed')]).toEqual([[], 'true']);
    expect(p.q('greeting')!.textContent).toContain(TEXT.en.greeting);
    allowed = true;
    await p.click('start-talking');
    expect(heard).toEqual([TEXT.en.greeting]);
    expect(made.filter((t) => t === TEXT.en.greeting).length).toBe(1);
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    await p.click('pause');
    document.body.click();
    await p.settle();
    expect(heard.length).toBe(1);
  });

  it('greets again in the other language, and not over someone who looks for help or writes', async () => {
    const p = await mount([], [], {}, true);
    p.root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await p.settle();
    expect(p.did).toEqual([`says: ${TEXT.en.greeting}`, `says: ${TEXT.tr.greeting}`]);
    await p.click('help');
    expect(p.wave()[0]).toBe('start');
    p.root.querySelector<HTMLButtonElement>('button[lang="en"]')!.click();
    await p.settle();
    expect(p.did.length).toBe(2);
    await p.click('mode-write');
    await p.click('close-help');
    expect(p.did.length).toBe(2);
  });

  it('opens for talking, but the microphone goes on only when the person asks', async () => {
    const p = await mount();
    expect(p.q('mode-talk')!.getAttribute('aria-pressed')).toBe('true');
    expect(p.hint()).toBe(TEXT.en.micStaysOn);
    expect(p.did).toEqual([]);
    await p.click('start-talking');
    expect(p.did).toContain('mic on');
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
  });

  it('turns the microphone on after editing only if it was on before', async () => {
    const p = await mount([reply('One.'), reply('Two.')], ['First try.', 'Second try.']);
    const ons = () => p.did.filter((d) => d === 'mic on').length;
    await p.click('start-talking');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('pause');
    await p.click('edit');
    await p.click('send-words');
    expect(p.said()).toEqual(['First try.']);
    expect([ons(), p.hint(), p.playing.length]).toEqual([1, TEXT.en.paused, 0]);
    await p.click('continue');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('edit');
    expect(p.hint()).toBe(TEXT.en.whileEditing);
    await p.click('send-words');
    expect(ons()).toBe(3);
  });

  it('lets words that are already there be sent, corrected or discarded without the microphone', async () => {
    const p = await mount([reply('Ok.')]);
    await p.click('mode-write');
    const box = p.q<HTMLTextAreaElement>('input')!;
    box.value = 'From an exercise.';
    box.dispatchEvent(new Event('input'));
    await p.click('mode-talk');
    expect(p.q('start-talking')).not.toBeNull();
    await p.click('edit');
    await p.click('discard');
    expect([p.q('words'), p.q('edit'), p.hint()]).toEqual([null, null, TEXT.en.micStaysOn]);
    await p.click('mode-write');
    p.q<HTMLTextAreaElement>('input')!.value = 'Again.';
    p.q('input')!.dispatchEvent(new Event('input'));
    await p.click('mode-talk');
    await p.click('send-words');
    expect(p.said()).toEqual(['Again.']);
    expect(p.did).toEqual([]);
  });

  it('makes the line the person answers again the large one', async () => {
    const role = { playing: 'your flatmate' };
    const p = await mount([reply('Sorry, forgot.', role), reply('Great, thanks!', role)], ['Practise.', 'No problem.']);
    await p.click('start-talking');
    await p.turn();
    p.playing.at(-1)!.end();
    await p.settle();
    await p.turn();
    const large = () => [...p.root.querySelectorAll('li.current')].map((l) => l.textContent);
    expect(large()).toEqual([expect.stringContaining('Great, thanks!')]);
    await p.click('go-back');
    await p.click('try-again');
    expect(large()).toEqual([expect.stringContaining('Sorry, forgot.')]);
  });

  it('shows whose turn it is in the wave, and gives the app its own colours back at the end', async () => {
    const p = await mount([reply('What helped?')], ['I had a long day.']);
    expect(p.wave()[0]).toBe('start');
    expect(document.documentElement.classList.contains('guide-room')).toBe(true);
    await p.click('start-talking');
    expect(p.wave()).toEqual(['listening', 0, null]);
    await p.talk();
    await p.quiet(PACE.turn + 100);
    expect(p.wave()[0]).toBe('sending');
    expect(p.wave()[2]).toBeGreaterThan(0);
    await p.settle(10_000);
    expect(p.wave()[0]).toBe('speaking');
    await p.click('pause');
    expect(p.wave()).toEqual(['rest', 0, null]);
    await p.click('mode-write');
    expect(p.wave()[0]).toBe('rest');
    p.fixture.destroy();
    expect(document.documentElement.classList.contains('guide-room')).toBe(false);
  });

  it('moves the wave with whoever is speaking: the person, the Guide, and the person again who interrupts', async () => {
    const p = await mount([reply('That sounds long. What helped?')], ['I had a long day.']);
    const level = () => p.wave()[1] as number;
    await p.click('start-talking');
    for (let i = 0; i < 20; i++) p.hears(-60);
    expect(level()).toBeLessThan(0.05);
    // Heard at once, a little, and fully as soon as it's judged to be speech.
    p.hears(-25);
    expect(level()).toBeGreaterThan(0.2);
    await p.talk(100);
    p.hears(-25);
    expect(level()).toBeGreaterThan(0.6);
    p.hears(-60);
    expect(level()).toBeLessThan(0.05);
    await p.turn();
    expect(p.wave()[0]).toBe('speaking');
    // The microphone may hear the Guide: only the Guide's own sound counts.
    p.hears(-20);
    expect(level()).toBe(0);
    p.playing.at(-1)!.loud(-60);
    p.playing.at(-1)!.loud(-20);
    expect(level()).toBeGreaterThan(0.8);
    // Between two sentences, nothing is left of the one before.
    p.playing.at(-1)!.end();
    await p.settle();
    expect([p.playing.at(-1)!.text, level()]).toEqual(['What helped?', 0]);
    p.playing.at(-1)!.loud(-20);
    const cut = p.playing.at(-1)!;
    await p.talk();
    cut.loud(-20);
    expect([p.wave()[0], level()]).toEqual(['listening', 0]);
    p.hears(-25);
    expect(level()).toBeGreaterThan(0.5);
    await p.click('pause');
    expect(p.wave().slice(0, 2)).toEqual(['rest', 0]);
  });

  it('goes from turn to turn without another press', async () => {
    const p = await mount([reply('That sounds long. What helped?'), reply('Good.')], ['I had a long day.', 'A walk.']);
    await p.click('start-talking');
    await p.turn();
    expect(p.said()).toEqual(['I had a long day.']);
    expect(p.playing.at(-1)!.text).toBe('That sounds long.');
    expect(p.root.querySelector('.aloud .now')!.textContent).toBe('That sounds long.');
    p.playing.at(-1)!.end();
    await p.settle();
    expect(p.playing.at(-1)!.text).toBe('What helped?');
    p.playing.at(-1)!.end();
    await p.settle();
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    // Nothing of the Guide's voice is left in the wave when it's the person's turn.
    expect(p.wave()).toEqual(['listening', 0, null]);
    await p.turn();
    expect(p.said()).toEqual(['I had a long day.', 'A walk.']);
    expect(p.did.filter((d) => d.startsWith('mic'))).toEqual(['mic on']);
  });

  it('writes words down during pauses, and joins everything until it is sent', async () => {
    const p = await mount([], ['I wanted to tell her', 'that I was hurt.', 'But I didn’t.']);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(1000);
    expect(p.words()).toBe('I wanted to tell her');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    expect(p.hint()).toBe(TEXT.en.willBeSent);
    // They go on during the time to correct: nothing is sent, and it's one message.
    await p.settle(1500);
    await p.talk();
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    await p.settle(20_000);
    expect(p.sent).toEqual([]);
    await p.quiet(PACE.turn + 100);
    await p.settle(10_000);
    expect(p.said()).toEqual(['I wanted to tell her that I was hurt. But I didn’t.']);
  });

  it('waits for the words, however long writing them down takes', async () => {
    let done!: (t: string) => void;
    const p = await mount([], [new Promise<string>((r) => (done = r))]);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(9000);
    expect(p.hint()).toBe(TEXT.en.writingWords);
    done('Finally.');
    await p.settle();
    await p.quiet(100);
    expect(p.words()).toBe('Finally.');
    expect(p.hint()).toBe(TEXT.en.willBeSent);
    expect(p.sent).toEqual([]);
  });

  it('gives more time when it sounds unfinished', async () => {
    for (const t of ['I called her and', 'Onu aradım ama', 'Bilmiyorum...', 'Çünkü,', 'I think, um']) expect(unfinished(t), t).toBe(true);
    for (const t of ['I called her.', 'Onu aradım.', 'Hayır', 'What was it for the band?']) expect(unfinished(t), t).toBe(false);
    const p = await mount([], ['Onu aradım ama']);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.settle(PACE.confirm + 3 * PACE.perWord + 100);
    expect(p.sent).toEqual([]);
    await p.settle(PACE.confirm + 3 * PACE.perWord);
    expect(p.said()).toEqual(['Onu aradım ama']);
  });

  it('lets them correct with the microphone off, send now, or discard', async () => {
    const p = await mount([reply('All right.')], ['I am hungry.', 'Never mind.', 'Send this.']);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('edit');
    expect(p.did.at(-1)).toBe('mic off');
    await p.settle(30_000);
    expect(p.sent).toEqual([]);
    const box = p.q<HTMLTextAreaElement>('edit-words')!;
    box.value = 'I am angry.';
    box.dispatchEvent(new Event('input'));
    await p.settle();
    await p.click('send-words');
    expect(p.said()).toEqual(['I am angry.']);
    expect(p.did.filter((d) => d.startsWith('mic'))).toEqual(['mic on', 'mic off', 'mic on']);
    expect(p.playing.at(-1)!.text).toBe('All right.');
    p.playing.at(-1)!.end();
    await p.settle();
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('discard');
    await p.settle(30_000);
    expect([p.sent.length, p.words()]).toEqual([1, undefined]);
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('send-words');
    expect(p.said()).toEqual(['I am angry.', 'Send this.']);
  });

  it('sends nothing by itself when they want to confirm every message', async () => {
    const p = await mount([], ['Hello there.', 'And more.']);
    p.q<HTMLInputElement>('ask-first')!.click();
    await p.click('start-talking');
    await p.talk();
    await p.quiet(PACE.turn + 100);
    expect(p.hint()).toBe(TEXT.en.whenReady);
    await p.settle(60_000);
    expect(p.sent).toEqual([]);
    await p.talk();
    await p.quiet(PACE.turn + 100);
    await p.click('send-words');
    expect(p.said()).toEqual(['Hello there. And more.']);
  });

  it('stops the Guide when they talk, and keeps what they said', async () => {
    const p = await mount([reply('One thing. Another thing.')], ['Hi.', 'Wait, that is not it.']);
    await p.click('start-talking');
    await p.turn();
    expect(p.hint()).toBe(TEXT.en.toInterrupt);
    await p.talk(PACE.interrupt + 40);
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    expect(p.root.querySelector('.aloud')).toBeNull();
    expect(p.root.textContent).toContain('Another thing.');
    await p.quiet(PACE.turn + 100);
    await p.settle(10_000);
    expect(p.said()).toEqual(['Hi.', 'Wait, that is not it.']);
  });

  it('interrupts with the space bar or the button, and pauses with Esc', async () => {
    const p = await mount([reply('One. Two.'), reply('Three. Four.'), reply('Five.')], ['A b.', 'C d.', 'E f.']);
    await p.click('start-talking');
    await p.turn();
    await p.key(' ');
    expect([p.root.querySelector('.aloud'), p.hint()]).toEqual([null, TEXT.en.takeYourTime]);
    await p.turn();
    await p.click('interrupt');
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
    await p.turn();
    await p.key('Escape');
    expect([p.root.querySelector('.aloud'), p.hint(), p.did.at(-1)]).toEqual([null, TEXT.en.paused, 'mic off']);
    await p.click('continue');
    expect(p.hint()).toBe(TEXT.en.takeYourTime);
  });

  it('goes on reading after a cough, from the same sentence', async () => {
    const p = await mount([reply('One thing. Another thing.')], ['Hi.', '']);
    await p.click('start-talking');
    await p.turn();
    p.playing.at(-1)!.end();
    await p.settle();
    await p.talk(PACE.interrupt + 40);
    await p.quiet(PACE.phrase + 100);
    expect(p.did.filter((d) => d.startsWith('says')).slice(-2)).toEqual(['says: Another thing.', 'says: Another thing.']);
    expect(p.root.querySelector('.aloud')).not.toBeNull();
  });

  it('shows what may be the Guide’s own voice, asks, and never sends or drops it by itself', async () => {
    const text = 'You washed the dishes again. What would you have said?';
    const p = await mount([reply(text), reply('Yes.')], ['Hi.', 'What would you have said']);
    await p.click('start-talking');
    await p.turn();
    await p.talk(PACE.interrupt + 40);
    await p.quiet(PACE.turn + 100);
    await p.settle(30_000);
    expect(p.sent.length).toBe(1);
    expect(p.words()).toBe('What would you have said');
    expect(p.q('talk-note')!.textContent).toBe(TEXT.en.maybeEcho);
    await p.click('go-on');
    expect(p.playing.at(-1)!.text).toBe('You washed the dishes again.');
    // From now on the microphone waits while the Guide speaks, and the screen says so.
    expect(p.hint()).toBe(TEXT.en.toInterruptKey);
    await p.talk(3000);
    expect(p.root.querySelector('.aloud')).not.toBeNull();
    await p.key(' ');
    await p.click('send-words');
    expect(p.said()).toEqual(['Hi.', 'What would you have said']);
    // It was them after all, so they can talk over the Guide again.
    expect(p.hint()).toBe(TEXT.en.toInterrupt);
    expect([mayBeEcho('No, I was angry', text), mayBeEcho('dishes again', text), mayBeEcho('', text)]).toEqual([false, true, false]);
  });

  it('keeps what they say while the Guide is replying, shows it, and sends it only with their next words', async () => {
    let answer!: (s: Shown) => void;
    const p = await mount([new Promise<Shown>((r) => (answer = r)), reply('Fine.')], ['First.', 'One more thing.', 'That was all.']);
    await p.click('start-talking');
    await p.turn();
    expect(p.hint()).toBe(TEXT.en.waiting);
    await p.talk();
    answer(reply('An answer.'));
    await p.settle();
    // The Guide doesn't talk over them.
    expect(p.playing).toEqual([]);
    await p.quiet(PACE.turn + 100);
    expect(p.playing.at(-1)!.text).toBe('An answer.');
    expect(p.words()).toBe('One more thing.');
    expect(p.q('talk-note')!.textContent).toBe(TEXT.en.saidMeanwhile);
    p.playing.at(-1)!.end();
    await p.settle();
    await p.quiet(5000);
    await p.settle(30_000);
    expect(p.sent.length).toBe(1);
    await p.turn();
    expect(p.said()).toEqual(['First.', 'One more thing. That was all.']);
  });

  it('shows a short word said over the Guide too', async () => {
    const p = await mount([reply('An answer.')], ['Hi.', 'Yes.']);
    await p.click('start-talking');
    await p.turn();
    await p.talk(PACE.shortest + 30);
    await p.quiet(500);
    expect(p.root.querySelector('.aloud')).not.toBeNull();
    p.playing.at(-1)!.end();
    await p.settle();
    expect(p.words()).toBe('Yes.');
    expect(p.q('talk-note')!.textContent).toBe(TEXT.en.saidMeanwhile);
  });

  it('says so when words couldn’t be made out', async () => {
    const p = await mount([], ['']);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(PACE.phrase + 100);
    expect(p.hint()).toBe(TEXT.en.unclearWords);
    expect(p.sent).toEqual([]);
  });

  it('stops talking at any sign of danger: microphone off, nothing read aloud but one neutral sentence', async () => {
    for (const [over, listen] of [
      [{ prepared: true, danger: 'self', support: true }, false],
      [{ danger: 'abuse' }, true],
      [{ support: true }, true],
    ] as const) {
      const p = await mount([reply('Are you safe right now?', over), reply('More.')], ['Something serious.']);
      await p.click('start-talking');
      await p.turn();
      expect(p.did.filter((d) => d.startsWith('says'))).toEqual([`says: ${TEXT.en.look}`]);
      expect(p.did).toContain('mic off');
      expect(p.hint()).toBe(TEXT.en.lookOff);
      expect(p.root.querySelector('li.current .said')!.textContent).toBe('Are you safe right now?');
      expect(!!p.q('support')).toBe('support' in over);
      expect(!!p.q('listen')).toBe(listen);
      await p.settle(60_000);
      expect(p.sent.length).toBe(1);
    }
  });

  it('stops in the same way when no reply came, or it was blocked or couldn’t be checked', async () => {
    for (const why of ['blocked', 'failure', 'unchecked', 'limit'] as const) {
      const p = await mount([{ kind: 'none', why }], ['Hello.']);
      await p.click('start-talking');
      await p.turn();
      expect(p.did.filter((d) => d.startsWith('says')), why).toEqual([`says: ${TEXT.en.look}`]);
      expect(p.hint()).toBe(TEXT.en.lookOff);
      expect(p.q('problem')).not.toBeNull();
    }
  });

  it('turns the microphone off for help, writing, leaving, a hidden page and a long silence, and keeps the words', async () => {
    const ways: [string, (p: Awaited<ReturnType<typeof mount>>) => Promise<unknown> | void][] = [
      ['help', (p) => p.click('help')],
      ['write', (p) => p.click('mode-write')],
      ['hidden', async (p) => {
        vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
        await p.settle();
        vi.restoreAllMocks();
      }],
      ['quiet', (p) => p.quiet(PACE.quiet + 100)],
      ['leaving', (p) => p.fixture.destroy()],
    ];
    for (const [name, way] of ways) {
      const p = await mount([], ['Half a sentence']);
      await p.click('start-talking');
      if (name !== 'quiet') await p.talk();
      expect(p.did.at(-1), name).toBe('mic on');
      await way(p);
      expect(p.did.filter((d) => d.startsWith('mic')), name).toEqual(['mic on', 'mic off']);
      if (name === 'help') expect([p.words(), p.hint()]).toEqual(['Half a sentence', TEXT.en.paused]);
      if (name === 'write') expect(p.q<HTMLTextAreaElement>('input')!.value).toBe('Half a sentence');
      if (name === 'quiet') expect(p.hint()).toBe(TEXT.en.quietOff);
      if (name !== 'leaving') await p.settle(60_000);
      expect(p.sent, name).toEqual([]);
    }
  });

  it('drops everything on “Leave quickly”, also what is still being written down', async () => {
    let done!: (t: string) => void;
    const p = await mount([], [new Promise<string>((r) => (done = r))]);
    (p.fixture.componentInstance as unknown as { goTo: (url: string) => void }).goTo = () => undefined;
    await p.click('start-talking');
    await p.talk();
    await p.quiet(1000);
    await p.click('exit');
    done('Private.');
    await p.settle();
    expect(p.root.textContent).not.toContain('Private.');
    expect(p.did.at(-1)).toBe('mic off');
  });

  it('keeps one conversation when they change between talking and writing', async () => {
    const p = await mount([reply('Written answer.'), reply('Spoken answer.')], ['And now aloud.']);
    await p.click('mode-write');
    const box = p.q<HTMLTextAreaElement>('input')!;
    box.value = 'Typed.';
    box.dispatchEvent(new Event('input'));
    await p.settle();
    await p.click('send');
    expect(p.playing).toEqual([]);
    await p.click('mode-talk');
    expect(p.did).toEqual([]);
    await p.click('start-talking');
    await p.turn();
    expect(p.said()).toEqual(['Typed.', 'And now aloud.']);
    expect(p.playing.at(-1)!.text).toBe('Spoken answer.');
  });

  it('is for writing when the voice program isn’t running, and says what may be lost when it stops', async () => {
    const off = await mount([], [], { ready: async () => false });
    expect(off.q('mode-write')!.getAttribute('aria-pressed')).toBe('true');
    expect(off.q('input')).not.toBeNull();
    const p = await mount([], [new Error('gone')]);
    await p.click('start-talking');
    await p.talk();
    await p.quiet(1000);
    expect(p.hint()).toBe(TEXT.en.talkFailed);
    expect(p.did.at(-1)).toBe('mic off');
    const m = await mount();
    await m.click('start-talking');
    m.lose();
    await m.settle();
    expect(m.hint()).toBe(TEXT.en.talkFailed);
    const refused = await mount([], [], { listen: async () => Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' })) });
    await refused.click('start-talking');
    expect(refused.hint()).toBe(TEXT.en.voiceTrouble.refused);
  });

  it('keeps the beginning of the first word, and leaves out noises', () => {
    const ears = new Ears();
    const feed = (n: number, likely: number, guarded = false) => Array.from({ length: n }, (_, k) => ears.take(new Float32Array(WINDOW).fill(k), likely, guarded)).filter(Boolean);
    expect(feed(10, 0.1)).toEqual([]);
    expect(feed(3, 0.9)).toEqual([]);
    expect(feed(30, 0.1)).toEqual([]);
    const [start] = feed(20, 0.9);
    expect(start).toEqual({ what: 'start' });
    const [phrase] = feed(30, 0.1);
    expect(phrase!.what).toBe('phrase');
    // 15 pieces from before the first word, 20 of speech and 25 of silence.
    expect((phrase as { sound: Float32Array }).sound.length).toBe((15 + 20 + 25) * WINDOW);
  });

  it('marks the sentence being read without changing a single character', () => {
    const text = 'Bu zor. “Gitme!” dedi mi?\n\nSonra… – ne oldu';
    expect(piecesOf(text).map((x) => x.text).join('')).toBe(text);
    expect(piecesOf(text).filter((x) => x.n >= 0).map((x) => x.n)).toEqual([0, 1, 2, 3, 4]);
  });
});
