import { computed, signal } from '@angular/core';

import type { Message } from './guide';
import { Ears, PACE, RATE, joined } from './guide-ears';
import type { Sounding } from './guide-hearing';
import { Hearing } from './guide-hearing';
import type { PageLanguage } from './guide-text';
import type { GuideVoice, ReadEnd } from './guide-voice';
import type { VoiceDevice } from './guide-voice-device';
import { wavOf } from './guide-voice-device';

/** Why the microphone is off. `look`: there's something the person has to read, such as a safety message. */
export type Off = 'paused' | 'quiet' | 'look' | 'editing' | 'refused' | 'noMic' | 'failed';
/** Why the words on screen aren't sent by themselves. `echo`: they may be the Guide's own voice. `aside`: said while the Guide was replying. */
export type Held = 'echo' | 'aside' | 'kept';
export type View = 'start' | 'asking' | 'listening' | 'writing' | 'confirm' | 'held' | 'waiting' | 'speaking' | 'editing' | 'off';

/** What the turn-taking needs from the page. The words on screen are the page's draft, so nothing is lost between the two modes. */
export interface TalkPage {
  lang(): PageLanguage;
  draft(): string;
  write(text: string): void;
  send(): void;
  waiting(): boolean;
  /** Reads a reply aloud, from this sentence on. */
  read(at: number, from: number): Promise<ReadEnd>;
  text(at: number): string;
  /** Said when there's something to read. The same for everything, so it tells nobody nearby what it is. */
  look(): string;
}

const words = (text: string): string[] => text.toLocaleLowerCase('tr').match(/[\p{L}\p{N}]+/gu) ?? [];
const GOES_ON = /(…|\.\.\.|[,:–-])$|(?<!\p{L})(ve|ama|fakat|çünkü|yani|ya da|veya|şey|eğer|and|but|because|so|or|if|the|to|um|uh)[.…]*$/iu;

/** It sounds as if more is coming. Only gives more time: it never decides that someone has finished. */
export const unfinished = (text: string): boolean => GOES_ON.test(text.trim());

/** Nearly all of these words are in what the Guide was saying, so the microphone may have heard the Guide. */
export function mayBeEcho(heard: string, said: string): boolean {
  const known = new Set(words(said));
  const all = words(heard);
  return all.length > 0 && all.filter((w) => known.has(w)).length / all.length >= 0.8;
}

/** Someone may be in danger, or the Guide can't say: talking stops, and the person decides what's next. */
export const serious = (m: Message | undefined): boolean => m?.who !== 'guide' || !!(m.prepared || m.support || m.danger);

/**
 * A Conversation Guide (Lab only, 2026-12-27; docs/conversation-guide-talking-proposal.md): a spoken
 * conversation without a press for every turn. It only decides when the person's words are sent and when a
 * checked reply is read aloud. The conversation, its instruction and its check don't know about it.
 *
 * The microphone goes on only when the person asks for it. What was said is written down in pieces, during
 * the pauses, and a pause never ends a turn by itself: going on always joins the same message until it's
 * sent. Speech that may not be meant for the Guide is shown and waits, and is never dropped without a word.
 */
export class GuideTalk {
  readonly mic = signal<'off' | 'asking' | 'on'>('off');
  readonly off = signal<Off | null>(null);
  readonly talking = signal(false);
  readonly writing = signal(false);
  /** The time to correct or cancel, while it runs, in milliseconds. */
  readonly confirming = signal<number | null>(null);
  readonly held = signal<Held | null>(null);
  readonly unclear = signal(false);
  /** The person wants to send every message themselves. */
  readonly askFirst = signal(false);
  /** The Guide can be interrupted by talking. Not after its own voice may have been heard. */
  readonly talkOver = signal(true);
  /** How the person sounds now, for the wave. */
  readonly sounding = signal<Sounding | null>(null);

  readonly view = computed<View>(() => {
    if (this.mic() === 'asking') return 'asking';
    if (this.mic() === 'off') return this.off() === 'editing' ? 'editing' : this.off() ? 'off' : 'start';
    if (this.voice.reading() !== null) return 'speaking';
    if (this.talking()) return 'listening';
    if (this.page.waiting()) return 'waiting';
    if (this.confirming() !== null) return 'confirm';
    if (this.writing()) return 'writing';
    if (this.page.draft().trim()) return this.held() || this.askFirst() ? 'held' : 'writing';
    return 'listening';
  });

  private ears = new Ears();
  private open?: { stop(): void };
  /** Ends with "New conversation", "Leave quickly" and leaving the page: whatever is still on its way is dropped. */
  private life = new AbortController();
  private spoken: { sound: Float32Array; how: 'turn' | 'cut' | 'aside' }[] = [];
  private how: 'turn' | 'cut' | 'aside' = 'turn';
  private busy = false;
  /** How many words the last piece added. */
  private fresh = 0;
  /** Counts what was discarded, so words still on their way to a discarded message don't come back. */
  private message = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private readonly hearing = new Hearing();
  /** A reply that came while the person was talking: read aloud once they've finished. */
  readonly toRead = signal<number | null>(null);
  /** The greeting, while it's being said. It may have begun before the microphone was on. */
  private greeting?: Promise<ReadEnd>;
  private cut: { at: number; from: number } | null = null;
  /** Just after the Guide stops, the room may still hold its voice. */
  private tail = 0;
  private lookSound?: { lang: PageLanguage; sound: Promise<Blob | undefined> };
  private calling?: AbortController;
  /** What comes after editing: talking again, or the microphone as it was, off. */
  private after: Off | null | 'talk' = null;

  constructor(
    private readonly voice: GuideVoice,
    private readonly device: VoiceDevice,
    private readonly page: TalkPage,
  ) {}

  /** The Guide speaks first, before the person has pressed anything. The microphone stays as it is. */
  async greet(at: number): Promise<ReadEnd> {
    const greeting = (this.greeting = this.page.read(at, 0));
    if (this.mic() === 'on') void this.follow(greeting);
    const how = await greeting;
    if (this.greeting === greeting) this.greeting = undefined;
    return how;
  }

  /** Only ever called because the person pressed something. A greeting goes on: they press to answer it. */
  async start(): Promise<void> {
    if (this.mic() !== 'off') return;
    if (!this.greeting) this.voice.stop();
    this.calling?.abort();
    this.off.set(null);
    this.unclear.set(false);
    this.mic.set('asking');
    this.held.set(this.page.draft().trim() ? (this.held() ?? 'kept') : null);
    const life = this.life;
    this.prepareLook();
    try {
      const open = await this.device.listen((sound, likely) => this.hear(sound, likely), () => this.suspend('failed'), (piece) => !life.signal.aborted && this.sounds(piece));
      if (life.signal.aborted || this.mic() !== 'asking') return open.stop();
      this.open = open;
      this.ears = new Ears();
      this.mic.set('on');
      if (this.greeting) void this.follow(this.greeting);
      else if (this.toRead() !== null) void this.read(this.toRead()!, 0);
    } catch (e) {
      if (life.signal.aborted || this.mic() !== 'asking') return;
      const name = (e as Error)?.name;
      this.mic.set('off');
      this.off.set(name === 'NotFoundError' ? 'noMic' : name === 'NotAllowedError' ? 'refused' : 'failed');
    }
  }

  /** Made before it's needed, so that it can be said at once, even if the voice program stops. */
  prepareLook(): void {
    const lang = this.page.lang();
    if (this.lookSound?.lang !== lang) this.lookSound = { lang, sound: this.device.say(this.page.look(), lang, this.life.signal).catch(() => undefined) };
  }

  /** The microphone and the Guide's voice go off at once. What was already said is still written down, and waits. */
  suspend(why: Off): void {
    if (this.mic() === 'off') return;
    this.stopCounting();
    this.voice.hush();
    this.open?.stop();
    this.open = undefined;
    const rest = this.ears.rest();
    if (rest) this.spoken.push({ sound: rest, how: this.how });
    this.talking.set(false);
    this.toRead.set(null);
    this.cut = null;
    this.mic.set('off');
    this.off.set(why);
    this.held.update((h) => h ?? 'kept');
    this.sounding.set(null);
    if (why === 'look') void this.call();
    if (why === 'failed') void this.voice.look();
    void this.writeDown();
  }

  /** The person corrects the words themselves. */
  edit(): void {
    this.after = this.mic() === 'off' ? this.off() : 'talk';
    if (this.after === 'talk') this.suspend('editing');
    else this.off.set('editing');
  }

  /** Done editing. The microphone comes back only if it was on: a press on Send never turns it on by itself. */
  edited(): void {
    if (this.after === 'talk') void this.start();
    else this.off.set(this.after);
  }

  /** Everything stops, and nothing still on its way is kept. */
  stop(): void {
    this.life.abort();
    this.life = new AbortController();
    this.calling?.abort();
    this.lookSound = undefined;
    this.greeting = undefined;
    this.ears = new Ears();
    this.spoken = [];
    this.suspend('paused');
    this.off.set(null);
    this.mic.set('off');
    this.held.set(null);
    this.unclear.set(false);
    this.writing.set(false);
    this.busy = false;
    this.talkOver.set(true);
  }

  /** The person stops the Guide to say something. */
  interrupt(): void {
    if (this.voice.reading() === null) return;
    this.voice.hush();
    this.ears.quiet = 0;
  }

  /** On from where the Guide was stopped by what may have been its own voice. */
  goOn(): void {
    const cut = this.cut;
    if (cut) void this.read(cut.at, cut.from);
  }

  discard(): void {
    this.stopCounting();
    this.spoken = [];
    this.message++;
    this.held.set(null);
    this.page.write('');
  }

  /** The page has just sent the words. */
  sent(): void {
    this.stopCounting();
    // It was the person, not the Guide's own voice, so they can talk over the Guide again.
    if (this.held() === 'echo') this.talkOver.set(true);
    this.held.set(null);
    this.unclear.set(false);
    this.cut = null;
  }

  /** The Guide's answer is on the screen: `at` is its place, or null when none came. */
  replied(at: number | null, message?: Message): void {
    if (this.mic() === 'off') return;
    if (at === null || serious(message)) return this.suspend('look');
    if (this.talking() || this.mic() === 'asking') this.toRead.set(at);
    else void this.read(at, 0);
  }

  setAskFirst(on: boolean): void {
    this.askFirst.set(on);
    if (on) this.stopCounting();
  }

  /** While the Guide speaks, the microphone may hear the Guide, so only the Guide's own sound counts. */
  private sounds(piece: Float32Array): void {
    this.sounding.set(this.voice.reading() === null ? this.hearing.heard(piece) : null);
  }

  private hear(sound: Float32Array, likely: number): void {
    if (this.mic() !== 'on') return;
    const reading = this.voice.reading() !== null;
    this.hearing.judged(likely);
    // Once the Guide may have heard itself, the microphone waits while it speaks. The screen says so.
    if (reading && !this.talkOver()) return;
    if (this.tail) this.tail--;
    const e = this.ears.take(sound, likely, reading || this.tail > 0);
    if (e?.what === 'start') this.began(reading);
    else if (e) this.ended(e.sound, e.what === 'aside' ? 'aside' : this.how);
    this.next();
  }

  private began(reading: boolean): void {
    this.stopCounting();
    this.unclear.set(false);
    this.talking.set(true);
    this.how = reading ? 'cut' : this.page.waiting() ? 'aside' : 'turn';
    if (!reading) return;
    this.cut = { at: this.voice.reading()!, from: this.voice.sentence() };
    this.voice.hush();
  }

  private ended(sound: Float32Array, how: 'turn' | 'cut' | 'aside'): void {
    this.talking.set(false);
    this.spoken.push({ sound, how });
    void this.writeDown();
  }

  /** What follows from the silence so far. */
  private next(): void {
    if (this.mic() !== 'on' || this.talking() || this.voice.reading() !== null) return;
    const quiet = this.ears.quiet;
    if (this.toRead() !== null) {
      if (quiet >= PACE.turn) void this.read(this.toRead()!, 0);
      return;
    }
    if (this.busy || this.spoken.length || this.page.waiting()) return;
    if (quiet >= PACE.quiet) return this.suspend('quiet');
    if (this.confirming() !== null || quiet < PACE.turn || this.held() || this.askFirst() || !this.page.draft().trim()) return;
    const time = (PACE.confirm + this.fresh * PACE.perWord) * (unfinished(this.page.draft()) ? 2 : 1);
    this.confirming.set(time);
    this.timer = setTimeout(() => {
      this.confirming.set(null);
      this.page.send();
    }, time);
  }

  private stopCounting(): void {
    clearTimeout(this.timer);
    this.confirming.set(null);
  }

  /** One piece at a time. What's said meanwhile is written down together, so it never falls far behind. */
  private async writeDown(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const life = this.life;
    // The voices need the computer while the Guide speaks, so what was said then waits until it has finished.
    while (this.spoken.length && this.voice.reading() === null) {
      const batch = this.spoken.splice(0);
      const message = this.message;
      const how = (['turn', 'cut', 'aside'] as const).find((h) => batch.some((b) => b.how === h))!;
      this.writing.set(true);
      const edge = new Float32Array(RATE / 5);
      const text = await this.device.hear(wavOf(joined([edge, ...batch.map((b) => b.sound), edge]), RATE), this.page.lang(), life.signal).catch(() => null);
      if (life.signal.aborted) return;
      if (text === null) {
        this.spoken = [];
        if (this.mic() === 'off') void this.voice.look();
        else this.suspend('failed');
        this.off.set('failed');
      } else if (message !== this.message) continue;
      else if (text) this.add(text, how);
      else this.nothing(how);
    }
    this.busy = false;
    this.writing.set(false);
  }

  private add(text: string, how: 'turn' | 'cut' | 'aside'): void {
    this.unclear.set(false);
    const echo = how === 'cut' && !!this.cut && mayBeEcho(text, this.page.text(this.cut.at));
    this.page.write([this.page.draft().trimEnd(), text].filter(Boolean).join(' '));
    this.fresh = words(text).length;
    if (this.mic() !== 'on') return;
    if (echo) {
      this.talkOver.set(false);
      this.held.set('echo');
    } else if (how === 'aside') this.held.update((h) => h ?? 'aside');
    else this.held.set(null);
  }

  /** There was sound, but no words. A cough mustn't cost the rest of the reply; otherwise the person is told. */
  private nothing(how: 'turn' | 'cut' | 'aside'): void {
    if (this.mic() !== 'on' || this.talking()) return;
    if (how === 'cut' && this.cut && !this.page.draft().trim()) return this.goOn();
    if (how !== 'aside') this.unclear.set(true);
  }

  private async read(at: number, from: number): Promise<void> {
    this.stopCounting();
    this.toRead.set(null);
    this.cut = null;
    this.unclear.set(false);
    await this.follow(this.page.read(at, from));
  }

  /** What comes after the Guide has spoken, or was stopped. */
  private async follow(reading: Promise<ReadEnd>): Promise<void> {
    const life = this.life;
    const how = await reading;
    if (life.signal.aborted || this.mic() !== 'on') return;
    if (how === 'failed' || how === 'blocked') return this.suspend('failed');
    this.tail = 10;
    if (how === 'done') this.ears.quiet = 0;
    void this.writeDown();
  }

  /** Asks the person to look at the screen. If that can't be said, the screen still shows everything. */
  private async call(): Promise<void> {
    const { signal: stopped } = (this.calling = new AbortController());
    const sound = await this.lookSound?.sound;
    if (sound && !stopped.aborted) await this.device.play(sound, stopped).catch(() => undefined);
  }
}

