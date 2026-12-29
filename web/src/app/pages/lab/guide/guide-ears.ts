/** Sound as the voice program needs it: one channel, 16,000 samples a second, judged 32 ms at a time. */
export const RATE = 16_000;
export const WINDOW = 512;
const MS = (WINDOW / RATE) * 1000;

/**
 * How a spoken conversation is paced, in milliseconds. First settings, to be changed after trying them
 * with real speech; nothing else depends on their exact values.
 */
export const PACE = {
  /** Less speech than this is taken for a noise. */
  shortest: 200,
  /** Clear speech for this long, while the Guide is speaking, stops the Guide. */
  interrupt: 320,
  /** After this much silence, what was said so far is written down. It doesn't end the person's turn. */
  phrase: 800,
  /** Someone who has talked for this long without such a pause: a shorter one will do. */
  longPhrase: 20_000,
  shortPause: 320,
  /** The person's turn can end only after this much silence, and once everything is written down. */
  turn: 1500,
  /** Then this long to correct, cancel or go on, longer for more new words, and double when it sounds unfinished. */
  confirm: 2000,
  perWord: 100,
  /** The microphone goes off after this long without speech. */
  quiet: 120_000,
};

export type Heard = { what: 'start' } | { what: 'phrase' | 'aside'; sound: Float32Array };

/**
 * A Conversation Guide (Lab only): when someone starts and stops talking, from how likely each 32 ms is to
 * be speech. It keeps the moment before the first word, so its beginning isn't lost.
 */
export class Ears {
  talking = false;
  /** Since the person last spoke. */
  quiet = 0;
  private before: Float32Array[] = [];
  private said: Float32Array[] = [];
  private speech = 0;
  private silence = 0;

  /**
   * The next 32 ms. `guarded`: the Guide is speaking, so it takes clearer and longer speech to count. Shorter
   * speech is handed over as an `aside`, so that it isn't lost without a word.
   */
  take(sound: Float32Array, likely: number, guarded = false): Heard | null {
    this.quiet += MS;
    const speaking = likely >= (guarded ? 0.6 : this.said.length ? 0.35 : 0.5);
    if (speaking) {
      if (!this.said.length) this.said = this.before.splice(0);
      this.said.push(sound);
      this.speech += MS;
      this.silence = 0;
      if (this.talking) this.quiet = 0;
      else if (this.speech >= (guarded ? PACE.interrupt : PACE.shortest)) {
        this.talking = true;
        this.quiet = 0;
        return { what: 'start' };
      }
      return null;
    }
    if (!this.said.length) {
      this.before.push(sound);
      if (this.before.length > 15) this.before.shift();
      return null;
    }
    this.said.push(sound);
    this.silence += MS;
    if (this.talking) return this.silence >= (this.said.length * MS > PACE.longPhrase ? PACE.shortPause : PACE.phrase) ? { what: 'phrase', sound: this.hand() } : null;
    if (this.silence < PACE.shortPause) return null;
    if (guarded && this.speech >= PACE.shortest) return { what: 'aside', sound: this.hand() };
    this.before = this.said.slice(-15);
    this.clear();
    return null;
  }

  /** What was being said when the microphone goes off, if anything. */
  rest(): Float32Array | null {
    return this.talking ? this.hand() : (this.clear(), null);
  }

  private hand(): Float32Array {
    const sound = joined(this.said);
    this.clear();
    return sound;
  }

  private clear(): void {
    this.said = [];
    this.speech = this.silence = 0;
    this.talking = false;
  }
}

export function joined(pieces: readonly Float32Array[]): Float32Array {
  const all = new Float32Array(pieces.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of pieces) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}

/** How loud it is, in decibels: 0 is the loudest there is, and -75 counts as silence. */
export function decibels(sound: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < sound.length; i++) sum += sound[i] * sound[i];
  return Math.max(-75, 10 * Math.log10(sum / Math.max(1, sound.length) + 1e-12));
}

/** Of this many pieces of sound, about 4 seconds, the quietest tenth is what the room sounds like. */
const LATELY = 125;

/**
 * How strongly a voice is speaking now, from 0 to 1, for the wave. Voices, microphones and rooms differ, so each
 * piece of 32 ms is compared with the room and with the loudest speech just before it, never with a fixed level.
 */
export class Intensity {
  private readonly lately: number[] = [];
  private top?: number;
  private sure = 0;

  next(db: number): number {
    if (this.lately.push(db) > LATELY) this.lately.shift();
    const room = [...this.lately].sort((a, b) => a - b)[Math.floor(this.lately.length / 10)];
    const top = this.top ?? room + 20;
    this.top = Math.max(room + 14, db > top ? top + (db - top) * 0.35 : top - 0.04);
    const from = Math.max(room + 6, this.top - 24);
    return Math.max(0, Math.min(1, (db - from) / (this.top - from))) ** 1.5;
  }

  /** The voice program has judged a piece: speech counts fully for the next 0.4 seconds, and other sounds a little. */
  judged(likely: number): void {
    this.sure = likely > 0.5 ? 13 : Math.max(0, this.sure - 1);
  }

  /** For a microphone, which hears more than a voice. */
  heard(db: number): number {
    return this.next(db) * (this.sure ? 1 : 0.35);
  }
}
