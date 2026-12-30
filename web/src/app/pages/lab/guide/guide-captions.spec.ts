import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppEnvironment } from '../../../shared/app-environment';
import type { Shown } from './guide';
import type { ArtStyle, Measure, Placed } from './guide-caption-styles';
import { CAPTION_STYLES, Composer } from './guide-caption-styles';
import { wordsIn } from './guide-caption-words';
import { PACE, RATE, WINDOW } from './guide-ears';
import { TEXT } from './guide-text';
import { GuideTransport } from './guide-transport';
import { VoiceDevice, wavOf } from './guide-voice-device';
import { LabGuidePage } from './lab-guide-page';

/** A sound with a voice in these stretches, in seconds, and silence between them. */
function voiceIn(stretches: [number, number][]): DataView {
  const samples = new Float32Array(Math.round((stretches.at(-1)![1] + 0.2) * RATE));
  for (const [a, b] of stretches) for (let i = Math.round(a * RATE); i < b * RATE; i++) samples[i] = 0.3 * Math.sin(i * 0.2);
  return new DataView(wavOf(samples, RATE));
}

const TEXTS: [string, 'en' | 'tr'][] = [
  ['So saying yes ends the awkward moment, but your Sunday is gone. You mentioned explaining. Does she usually ask why, or is that something you expect?', 'en'],
  ['Üç hafta uzun bir süre. Masaya oturuyorsun, ama aklın orada kalmıyor. Peki o anlarda aklın en çok nereye gidiyor?', 'tr'],
  ['Hi there! I’m your Guide. It’s nice to have you here. Before we begin, I’d love to get to know you a little. May I ask your name?', 'en'],
  ['Değerlendirilemeyenlerden misin, yoksa çekoslovakyalılaştıramadıklarımızdan mı? Evet.', 'tr'],
  ['It is what it is. Why?', 'en'],
  ['When you told your manager that the deadline couldn’t possibly work without another pair of hands what did you hope would happen next', 'en'],
];

describe('Lab: A Conversation Guide, the words of the captions', () => {
  it('keeps every word in order, in phrases short enough to take in, with one that stands out in each', () => {
    for (const [text, lang] of TEXTS) {
      const { phrases, sentences } = wordsIn(text, lang, voiceIn([[0.1, 3], [3.4, 7]]));
      const bare = (s: string) => s.replace(/[^\p{L}\p{N}’ ]/gu, '');
      expect(bare(phrases.flat().map((w) => w.text).join(' '))).toBe(bare(text));
      expect(sentences.map((s) => s.text).join(' ')).toBe(text);
      for (const p of phrases) {
        expect(p.length).toBeLessThanOrEqual(6);
        expect(p.filter((w) => w.weight === 2).length).toBe(1);
      }
      const times = phrases.flat().map((w) => w.from);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });

  it('matches the pauses in the sound to the pauses in the text', () => {
    const { phrases } = wordsIn('Masaya oturuyorsun, ama aklın orada kalmıyor.', 'tr', voiceIn([[0.2, 1.6], [2.6, 4.4]]));
    const at = (text: string) => phrases.flat().find((w) => w.text === text)!.from;
    expect(at('Masaya')).toBeCloseTo(0.2, 1);
    expect(at('ama')).toBeCloseTo(2.6, 1);
  });

  it('lets meaning words stand out rather than small ones', () => {
    const { phrases } = wordsIn('Your Sunday is gone.', 'en', voiceIn([[0, 1.5]]));
    expect(phrases[0].map((w) => w.weight)).toEqual([0, 1, 0, 2]);
  });

  it('copes with more pauses than words, silence, and a text without words', () => {
    expect(wordsIn('Yes.', 'en', voiceIn([[0, 0.3], [0.6, 0.9], [1.2, 1.5]])).phrases[0][0].from).toBe(0);
    expect(wordsIn('Yes, really.', 'en', new DataView(wavOf(new Float32Array(RATE), RATE))).phrases.flat().length).toBe(2);
    expect(wordsIn('…', 'en', voiceIn([[0, 1]])).phrases).toEqual([]);
  });
});

describe('Lab: A Conversation Guide, the five caption styles', () => {
  const measure: Measure = (text, size) => ({ width: [...text].length * size * 0.5, up: size * 0.7, down: 0 });
  const arts = CAPTION_STYLES.filter((s): s is ArtStyle => s !== 'plain' && s !== 'off');
  const spaces = [{ width: 1150, height: 330 }, { width: 900, height: 330 }, { width: 900, height: 420 }];
  const over = (a: Placed, b: Placed) => Math.min(Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

  it('keeps every word inside its space and clear of the others, whatever the sentence', () => {
    for (const style of arts)
      for (const space of spaces) {
        const composer = new Composer(measure);
        for (const [text, lang] of TEXTS)
          for (const phrase of wordsIn(text, lang, voiceIn([[0, 8]])).phrases) {
            const placed = composer.place(style, phrase, { x: 0, y: 0, ...space, wave: space.height + 46 });
            const why = `${style} ${space.width}×${space.height}: ${phrase.map((w) => w.text).join(' ')}`;
            for (const p of placed) {
              expect(p.x, why).toBeGreaterThanOrEqual(-0.5);
              expect(p.x + p.width, why).toBeLessThanOrEqual(space.width + 0.5);
              if (style !== 'breath') expect(p.y, why).toBeGreaterThanOrEqual(-0.5);
              if (style !== 'breath') expect(p.y + p.height, why).toBeLessThanOrEqual(space.height + 0.5);
            }
            if (style !== 'breath') placed.forEach((a, i) => placed.slice(i + 1).forEach((b) => expect(over(a, b), `${why} (${a.text} × ${b.text})`).toBeLessThan(6)));
          }
      }
  });

  it('keeps rising words apart in Breath, also from those of the sentence before', () => {
    const area = { x: 0, y: 0, width: 1100, height: 330, wave: 376 };
    const composer = new Composer(measure);
    const all: { p: Placed; from: number; life: number }[] = [];
    let start = 100;
    for (const text of ['So saying yes ends the awkward moment,', 'but your Sunday is gone.', 'You mentioned explaining.', 'Does she usually ask why?']) {
      for (const phrase of wordsIn(text, 'en', voiceIn([[0, 2]])).phrases) for (const p of composer.place('breath', phrase, area, start)) all.push({ p, from: start + p.word.from, life: parseFloat(String(p.look['life'])) });
      start += 2.4;
    }
    for (let t = 100; t < start + 4; t += 0.1) {
      const seen = all.filter((w) => t > w.from + 0.2 && t < w.from + w.life * 0.85).map(({ p, from, life }) => ({ ...p, y: p.y + (parseFloat(String(p.look['up'])) * (t - from)) / life }));
      seen.forEach((a, i) => seen.slice(i + 1).forEach((b) => expect(over(a, b), `${a.text} × ${b.text}`).toBeLessThan(3)));
    }
  });

  it('writes whole phrases, except One word, and mixes upright and lying words', () => {
    const { phrases } = wordsIn(TEXTS[0][0], 'en', voiceIn([[0, 8]]));
    for (const style of arts) {
      const composer = new Composer(measure);
      const all = phrases.map((p) => composer.place(style, p, { x: 0, y: 0, width: 1000, height: 330, wave: 376 }));
      expect(all.map((p) => p.length), style).toEqual(phrases.map((p) => (style === 'oneWord' ? 1 : p.length)));
      if (style !== 'nearAndFar') expect(new Set(all.flat().map((p) => p.upright)).size, style).toBe(2);
    }
  });
});

describe('Lab: A Conversation Guide, captions on the page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function mount(answers: Shown[] = [], heard: string[] = [], blocked = false) {
    TestBed.resetTestingModule();
    let mic: ((sound: Float32Array, likely: number) => void) | undefined;
    const playing: { text: string; end: () => void }[] = [];
    const did: string[] = [];
    let silent = blocked;
    const device = {
      ready: async () => true,
      listen: async (hear: typeof mic) => ((mic = hear), did.push('mic on'), { stop: () => ((mic = undefined), void did.push('mic off')) }),
      hear: async () => heard.shift() ?? '',
      say: async (text: string) => Object.assign(new Blob([text]), { words: text }),
      play: (sound: Blob & { words: string }, signal: AbortSignal, _?: unknown, begins?: (wav: DataView) => void) =>
        new Promise<void>((done, failed) => {
          if (silent) return failed(Object.assign(new Error(), { name: 'NotAllowedError' }));
          playing.push({ text: sound.words, end: done });
          begins?.(voiceIn([[0, 3]]));
          signal.addEventListener('abort', () => done());
        }),
    };
    const transport = { health: async () => ({ ok: true, left: 50, madeUp: false }), ask: async () => answers.shift() ?? { kind: 'none', why: 'failure' } };
    TestBed.configureTestingModule({
      imports: [LabGuidePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true, offers: () => true } }, { provide: GuideTransport, useValue: transport }, { provide: VoiceDevice, useValue: device }],
    });
    const fixture = TestBed.createComponent(LabGuidePage);
    const root = fixture.nativeElement as HTMLElement;
    // The words are measured against the page, which has no sizes here.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.classList.contains('slot') ? new DOMRect(100, 460, 700, 220) : new DOMRect(0, 100, 1000, 350);
    });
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
    const sound = async (ms: number, likely: number) => {
      for (let k = 0; k < ms / 32; k++) {
        mic?.(new Float32Array(WINDOW), likely);
        await vi.advanceTimersByTimeAsync(32);
      }
      await settle();
    };
    const speak = async () => {
      await sound(1000, 0.95);
      await sound(PACE.turn + 100, 0.02);
    };
    const choose = async (style: string) => {
      if (!q('caption-styles')) await click('captions');
      root.querySelector<HTMLInputElement>(`input[value="${style}"]`)!.click();
      await settle(40);
    };
    /** What's drawn now: the words of an artistic style, or a plain caption. */
    const drawn = () => [...root.querySelectorAll('app-guide-captions .turn:not(.away) :is(.w.on, .w.rise, .plain)')].map((e) => e.textContent);
    /** Conversation text that can be seen while talking. */
    const read = () => [...root.querySelectorAll('.talking li.shown:not(.heard) .said')].map((e) => e.textContent);
    await settle();
    return { root, q, settle, click, speak, choose, drawn, read, playing, did, silent: (v: boolean) => (silent = v) };
  }
  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', text, playing: '', support: false, ...over });
  /** Ends the greeting, starts to talk, and lets the first message go. */
  async function answered(p: Awaited<ReturnType<typeof mount>>, said = 0) {
    p.playing[0].end();
    await p.settle(3000);
    await p.click('start-talking');
    await p.speak();
    // Until the reply begins to be heard, or for long enough when it won't be.
    for (let k = 0; k < 100 && !(said && p.playing.length > said); k++) await p.settle(100);
  }

  it('shows words as they’re heard, and no transcript', async () => {
    const p = await mount();
    await p.settle(500);
    const early = p.drawn().length;
    expect(early).toBeGreaterThan(0);
    expect(p.read()).toEqual([]);
    await p.settle(1500);
    p.playing[0].end();
    await p.settle(8000);
    expect(p.drawn()).toEqual([]);
    expect(p.read()).toEqual([]);
    expect(p.q('listen')).not.toBeNull();
    // For a screen reader, and under Write, everything is still there.
    expect(p.root.querySelector('app-guide-captions')!.getAttribute('aria-hidden')).toBe('true');
    expect(p.root.querySelector('ol')!.textContent).toContain(TEXT.en.greeting);
    await p.click('mode-write');
    expect([p.root.querySelector('.talking'), p.root.querySelector('app-guide-captions'), p.q('captions')]).toEqual([null, null, null]);
  });

  it('changes the style at once, without touching the voice or the microphone, and keeps it for the next visit', async () => {
    const p = await mount([reply('It sounds like a long week. What helped?')], ['Hello there.']);
    await answered(p, 1);
    const before = [...p.did];
    expect(p.playing.at(-1)!.text).toBe('It sounds like a long week.');
    await p.settle(2600);
    for (const style of CAPTION_STYLES) {
      await p.choose(style);
      const seen = p.drawn();
      if (style === 'off') expect(seen).toEqual([]);
      else if (style === 'plain') expect(seen).toEqual(['It sounds like a long week.']);
      else expect(seen.length, style).toBeGreaterThan(0);
    }
    expect(p.did).toEqual(before);
    expect(p.playing.length).toBe(2);
    expect(p.root.querySelector('.aloud')).not.toBeNull();
    await p.choose('breath');
    p.playing.at(-1)!.end();
    await p.settle(500);
    expect(p.playing.at(-1)!.text).toBe('What helped?');
    expect(p.root.querySelector('.w.rise')).not.toBeNull();
    expect((await mount()).q('captions')!.getAttribute('aria-label')).toBe('Caption style: Breath');
  });

  it('hangs the words of Breath still for someone who doesn’t want movement', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    localStorage.setItem('guide-captions-v1', 'breath');
    const p = await mount();
    await p.settle(500);
    vi.unstubAllGlobals();
    expect(p.root.querySelector('.w.rise')).toBeNull();
    expect(p.drawn().length).toBeGreaterThan(0);
  });

  it('closes the list with Esc or a press elsewhere, and Esc leaves the microphone on', async () => {
    const p = await mount();
    p.playing[0].end();
    await p.settle();
    await p.click('start-talking');
    await p.click('captions');
    p.root.querySelector('input:checked')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await p.settle();
    expect([p.q('caption-styles'), p.did]).toEqual([null, ['mic on']]);
    await p.click('captions');
    document.body.click();
    await p.settle();
    expect(p.q('caption-styles')).toBeNull();
  });

  it('falls back to a known style when what the browser kept isn’t one', async () => {
    localStorage.setItem('guide-captions-v1', 'nonsense');
    expect((await mount()).q('captions')!.getAttribute('aria-label')).toBe('Caption style: Crossing');
  });

  it('shows the person’s words as ordinary text until they’re sent, never as captions, also when captions are off', async () => {
    const p = await mount([reply('Tell me more.')], ['I can’t start studying.']);
    await p.choose('off');
    p.playing[0].end();
    await p.settle();
    await p.click('start-talking');
    await p.speak();
    expect(p.q('words')!.querySelector('.said')!.textContent).toBe('I can’t start studying.');
    expect(p.drawn()).toEqual([]);
    await p.settle(10_000);
    expect([p.q('words'), p.read()]).toEqual([null, []]);
  });

  it('writes a safety message out in full, whatever the style', async () => {
    for (const style of CAPTION_STYLES)
      for (const over of [{ support: true }, { prepared: true }, { danger: 'self' as never }]) {
        const p = await mount([reply('Are you safe right now?', over)], ['I want to disappear.']);
        await p.choose(style);
        await answered(p);
        expect([p.read(), p.drawn()], style).toEqual([['Are you safe right now?'], []]);
        if (p.q('listen')) await p.click('listen');
        expect([p.read(), p.drawn()], style).toEqual([['Are you safe right now?'], []]);
      }
  });

  it('writes out what wasn’t heard: a stopped reply, a greeting the browser kept silent, and a message without a reply', async () => {
    const p = await mount([reply('It sounds like a long week.')], ['Hello.', 'Still there?'], true);
    expect(p.read()).toEqual([TEXT.en.greeting]);
    p.silent(false);
    await p.click('start-talking');
    await p.settle(400);
    expect(p.read()).toEqual([]);
    p.playing[0].end();
    await p.settle();
    await p.speak();
    await p.settle(10_000);
    expect(p.read()).toEqual([]);
    await p.click('pause');
    expect(p.read()).toEqual(['It sounds like a long week.']);
    await p.click('listen');
    expect(p.read()).toEqual([]);
    p.playing.at(-1)!.end();
    await p.settle();
    expect(p.read()).toEqual([]);
    await p.click('continue');
    await p.speak();
    await p.settle(10_000);
    expect(p.q('problem')).not.toBeNull();
    expect(p.read()).toEqual(['Still there?']);
  });
});
