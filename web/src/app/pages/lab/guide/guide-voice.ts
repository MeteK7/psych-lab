import { signal } from '@angular/core';

import type { Message } from './guide';
import type { Sounding } from './guide-hearing';
import { Hearing } from './guide-hearing';
import { languageOf } from './guide-fallback';
import type { PageLanguage } from './guide-text';
import type { Recording, VoiceDevice } from './guide-voice-device';

export type VoiceTrouble = 'refused' | 'noMic' | 'nothing' | 'failed';

/** A reply in pieces that together are the whole text: a sentence with its number, or what stands between two (-1). */
export function piecesOf(text: string): { text: string; n: number }[] {
  let n = 0;
  return text
    .split(/((?<=[.?!…]["”’)]*)\s+|\n+)/)
    .filter(Boolean)
    .map((s) => ({ text: s, n: /[\p{L}\p{N}]/u.test(s) ? n++ : -1 }));
}

/** What is being heard now: its words, its sound, and when it began (performance.now). For the captions. */
export interface Saying {
  readonly text: string;
  readonly lang: PageLanguage;
  readonly wav: DataView;
  readonly started: number;
}

/** `blocked`: the browser plays no sound until the person has pressed something on the page. */
export type ReadEnd = 'done' | 'stopped' | 'failed' | 'blocked';

/** Its sentences, so the first can be heard while the next is being made. */
export const sentencesOf = (text: string): string[] => piecesOf(text).filter((p) => p.n >= 0).map((p) => p.text.trim());

const ENGLISH = /\b(the|you|your|and|to|is|it|that|of|in|a|i|what|for|with)\b/gi;
const TURKISH = /[çğıöşüâ]|(?<!\p{L})(bir|ve|bu|ne|de|da|mi|sen|ben|o|ama|var|yok|daha)(?!\p{L})/giu;

/** Which voice reads a reply: the reply's own language, which may not be the page's. */
export function languageOfReply(text: string, before: readonly Message[]): PageLanguage {
  const [en, tr] = [ENGLISH, TURKISH].map((r) => text.match(r)?.length ?? 0);
  return en === tr ? languageOf(before) : en > tr ? 'en' : 'tr';
}

/** Only the Guide's own checked replies are read aloud. Prepared safety messages aren't, until a professional has approved them. */
export const mayListen = (m: Message): boolean => m.who === 'guide' && !m.prepared;

/**
 * A Conversation Guide (Lab only, 2026-12-27; docs/conversation-guide-voice.md): speaking a message and
 * listening to a reply. It works on text the page already has, before a message is sent and after a reply
 * was checked, so the Guide, its instruction and its check don't know about it. What was heard is only
 * handed to the page: sending it stays with the person.
 */
export class GuideVoice {
  /** The voice program answers. Undefined until checked. */
  readonly ready = signal<boolean | undefined>(undefined);
  readonly stage = signal<'idle' | 'asking' | 'listening' | 'writing'>('idle');
  readonly seconds = signal(0);
  readonly trouble = signal<VoiceTrouble | null>(null);
  /** The reply being read aloud, by its place in the conversation, and whether its sound is still being made. */
  readonly reading = signal<number | null>(null);
  readonly preparing = signal(false);
  /** The sentence being heard, and how it sounds now, for the wave. */
  readonly sentence = signal(0);
  readonly sounding = signal<Sounding | null>(null);
  readonly saying = signal<Saying | null>(null);

  private turn?: AbortController;
  private recording?: Recording;
  private lang: PageLanguage = 'en';
  private clock?: ReturnType<typeof setInterval>;
  private sound?: AbortController;
  /** What the browser didn't let be heard, so it doesn't have to be made again. */
  private unheard?: { text: string; lang: PageLanguage; made: Promise<Blob>[] };
  private readonly hearing = new Hearing();
  private readonly device: VoiceDevice;

  constructor(device: VoiceDevice) {
    this.device = device;
  }

  async look(): Promise<void> {
    this.ready.set(await this.device.ready());
  }

  async speak(lang: PageLanguage): Promise<void> {
    if (this.stage() !== 'idle') return;
    // The microphone would hear the reply too.
    this.hush();
    this.trouble.set(null);
    this.lang = lang;
    const turn = (this.turn = new AbortController());
    this.stage.set('asking');
    try {
      const recording = await this.device.record();
      if (turn.signal.aborted) return recording.cancel();
      this.recording = recording;
      this.seconds.set(0);
      this.clock = setInterval(() => this.seconds.update((s) => s + 1), 1000);
      this.stage.set('listening');
    } catch (e) {
      if (turn.signal.aborted) return;
      this.trouble.set((e as Error)?.name === 'NotFoundError' ? 'noMic' : 'refused');
      this.stage.set('idle');
    }
  }

  /** Ends the recording and gives what was heard, or '' when there was nothing or it was cancelled. */
  async finish(): Promise<string> {
    const { recording, turn } = this;
    if (this.stage() !== 'listening' || !recording || !turn) return '';
    clearInterval(this.clock);
    this.recording = undefined;
    this.stage.set('writing');
    try {
      const text = await this.device.hear(await recording.stop(), this.lang, turn.signal);
      if (turn.signal.aborted) return '';
      if (!text) this.trouble.set('nothing');
      this.stage.set('idle');
      return text;
    } catch {
      if (!turn.signal.aborted) {
        this.stage.set('idle');
        this.failed();
      }
      return '';
    }
  }

  /** Stops speaking, and throws the recording away. */
  cancel(): void {
    this.turn?.abort();
    this.recording?.cancel();
    this.recording = undefined;
    clearInterval(this.clock);
    this.stage.set('idle');
  }

  /**
   * Reads a reply aloud, from its first sentence or a later one. Says whether it got to the end. `whole`: made in
   * one piece, so it starts later and flows better. For the greeting, whose short sentences would leave gaps.
   */
  async read(at: number, text: string, lang: PageLanguage, from = 0, whole = false): Promise<ReadEnd> {
    this.hush();
    if (this.stage() === 'asking' || this.stage() === 'listening') return 'stopped';
    this.trouble.set(null);
    const sound = (this.sound = new AbortController());
    const all = whole ? [text] : sentencesOf(text);
    const unheard = this.unheard?.text === text && this.unheard.lang === lang ? this.unheard.made : undefined;
    this.unheard = undefined;
    // Each is made as soon as the one before is ready, so a slow one later on is less often waited for. One at
    // a time: when the person stops the reply, at most one is made for nothing.
    let last: Promise<unknown> = Promise.resolve();
    const made = unheard ?? all.slice(from).map((s) => {
      const one = last.then(() => (sound.signal.throwIfAborted(), this.device.say(s, lang, sound.signal)));
      // Awaited later: a failure before then isn't an unhandled one.
      one.catch(() => undefined);
      last = one;
      return one;
    });
    this.reading.set(at);
    this.preparing.set(true);
    this.sentence.set(from);
    try {
      for (let k = from; k < all.length; k++) {
        const now = await made[k - from];
        if (sound.signal.aborted) return 'stopped';
        this.preparing.set(false);
        this.sentence.set(k);
        await this.device.play(
          now,
          sound.signal,
          (piece) => sound.signal.aborted || this.sounding.set(this.hearing.next(piece)),
          (wav) => this.saying.set({ text: all[k], lang, wav, started: performance.now() }),
        );
        if (sound.signal.aborted) return 'stopped';
        // Nothing is heard until the next sentence starts.
        this.sounding.set(null);
      }
      return 'done';
    } catch (e) {
      if (sound.signal.aborted) return 'stopped';
      if ((e as Error)?.name === 'NotAllowedError') {
        this.unheard = { text, lang, made };
        return 'blocked';
      }
      this.failed();
      return 'failed';
    } finally {
      if (this.sound === sound) this.hush();
    }
  }

  /** Stops reading aloud. */
  hush(): void {
    this.sound?.abort();
    this.sound = undefined;
    this.reading.set(null);
    this.preparing.set(false);
    this.sounding.set(null);
    this.saying.set(null);
  }

  /** Microphone and sound both off, at once. */
  stop(): void {
    this.cancel();
    this.hush();
    this.trouble.set(null);
  }

  private failed(): void {
    this.trouble.set('failed');
    void this.look();
  }
}
