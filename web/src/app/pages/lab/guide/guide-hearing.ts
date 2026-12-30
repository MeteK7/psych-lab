import { RATE, WINDOW, decibels } from './guide-ears';

/** What the wave is told about a voice: how strongly it speaks, how the sound differs from its usual sound, and its pitch. */
export interface Sounding {
  /** From 0 (silence) to 1 (the strongest speech). */
  readonly level: number;
  /** From deep to sharp, each part of the sound compared with what is usual for this voice, from -1 to 1. */
  readonly shape: Float32Array;
  /** Higher or lower than this voice usually is, from -1 to 1. */
  readonly pitch: number;
}

export const BANDS = 44;
/** Of this many pieces of sound, about 4 seconds, the quietest tenth is what the room sounds like. */
const LATELY = 125;
/** The ear hears 32 ms together with the 32 ms before it. */
const N = WINDOW * 2;
/** How strong each band usually is in speech, in decibels: where getting used to a voice starts. */
const USUAL = [
  -22.2, -20.9, -15.9, -16.3, -19.6, -21.3, -21.2, -21.4, -23.7, -27.7, -29.8, -30.5, -31.4, -32.8, -34.9, -37.1, -38.3, -39.4, -40.7, -41.4, -42.3, -43.1,
  -43.5, -43.7, -43.9, -44.6, -43.8, -44.4, -46.9, -48.7, -49.1, -49.9, -50.5, -51.5, -51.9, -52, -52.9, -52.9, -53.1, -53.4, -54.7, -56.7, -57.4, -58.6,
];

const clamp = (v: number, from = 0, to = 1) => Math.max(from, Math.min(to, v));
const mel = (f: number) => 1127 * Math.log(1 + f / 700);
const [LOW, HIGH] = [mel(95), mel(6800)];
/** Where a band lies in the spectrum. The bands are spaced as an ear hears them. */
const placeOf = (band: number) => (700 * (Math.exp((LOW + ((HIGH - LOW) * band) / (BANDS - 1)) / 1127) - 1)) / (RATE / N);

/**
 * A Conversation Guide (Lab only): listens to a voice for the wave, 32 ms at a time. Voices, microphones and rooms
 * differ, so everything is compared with the room and with how this voice usually sounds, never with a fixed level.
 * Nothing is kept but these averages.
 */
export class Hearing {
  private readonly last = new Float32Array(N);
  private readonly lately: number[] = [];
  private readonly usual = [...USUAL];
  private heardFor = 60;
  private normal = -28;
  private normalFor = 12;
  private missed = 0;
  private tone = 0;
  private toneFor = 0;
  private pitch = 0;
  private sure = 0;

  /** The voice program has judged a piece: speech counts fully for the next 0.4 seconds, and other sounds a little. */
  judged(likely: number): void {
    this.sure = likely > 0.5 ? 13 : Math.max(0, this.sure - 1);
  }

  /** For a microphone, which hears more than a voice. */
  heard(sound: Float32Array): Sounding {
    return this.next(sound, this.sure > 0);
  }

  next(sound: Float32Array, voice = true): Sounding {
    this.last.copyWithin(0, WINDOW);
    this.last.set(sound, WINDOW);
    const db = decibels(sound);
    if (this.lately.push(db) > LATELY) this.lately.shift();
    const room = [...this.lately].sort((a, b) => a - b)[Math.floor(this.lately.length / 10)];
    const gate = clamp((db - room - 6) / 6);
    const clear = voice && gate > 0.9;
    // Speech far below what was usual, for most of a second: this voice is simply quieter.
    if (clear) this.missed = db > this.normal - 18 ? 0 : this.missed + 1;
    if (this.missed > 20) [this.normal, this.normalFor, this.missed] = [db, 12, 0];
    const speaking = clear && db > this.normal - 18;
    if (speaking) {
      this.normalFor = Math.min(700, this.normalFor + 1);
      this.normal += (db - this.normal) / this.normalFor;
    }
    const over = db - this.normal;
    const level = gate * clamp(over < 0 ? 0.5 * (1 + over / 17) : 0.5 + (0.5 * over) / 9) * (voice ? 1 : 0.35);

    const power = this.spectrum();
    const shape = new Float32Array(BANDS);
    let mean = 0;
    for (let k = 0; k < BANDS; k++) {
      const [from, middle, to] = [placeOf(k - 1.1), placeOf(k), placeOf(k + 1.1)];
      let [sum, weight] = [0, 0];
      for (let i = Math.max(0, Math.floor(from)); i <= Math.ceil(to); i++) {
        const w = Math.max(0.02, 1 - Math.abs(i - middle) / Math.max(1.2, (to - from) / 2));
        sum += power[i] * w;
        weight += w;
      }
      const strength = 10 * Math.log10(sum / weight + 1e-10) - db;
      if (speaking) this.usual[k] += (strength - this.usual[k]) / Math.min(700, this.heardFor);
      shape[k] = clamp(strength - this.usual[k], -22, 22);
      mean += shape[k] / BANDS;
    }
    for (let k = 0; k < BANDS; k++) shape[k] = Math.tanh((shape[k] - mean) / 9);
    if (speaking) {
      this.heardFor++;
      this.follow(this.toneOf());
    } else this.pitch *= 0.93;
    return { level, shape, pitch: this.pitch };
  }

  private follow(tone: number): void {
    if (!tone) return;
    const semitones = 12 * Math.log2(tone);
    this.toneFor = Math.min(400, this.toneFor + 1);
    this.tone += (semitones - this.tone) / this.toneFor;
    this.pitch += (clamp((semitones - this.tone) / 6, -1, 1) - this.pitch) * 0.5;
  }

  /** How much of each frequency is in the last 64 ms, the newest counting most. */
  private spectrum(): Float32Array {
    const re = new Float32Array(N);
    const im = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) {
      const t = i / N;
      re[j] = this.last[i] * (t < 0.8 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.8) : 0.5 + 0.5 * Math.cos((Math.PI * (t - 0.8)) / 0.2));
      let m = N >> 1;
      for (; m >= 1 && j & m; m >>= 1) j ^= m;
      j |= m;
    }
    for (let size = 2; size <= N; size <<= 1) {
      for (let k = 0; k < size / 2; k++) {
        const [c, s] = [Math.cos((-2 * Math.PI * k) / size), Math.sin((-2 * Math.PI * k) / size)];
        for (let i = k; i < N; i += size) {
          const j = i + size / 2;
          const [r, q] = [re[j] * c - im[j] * s, re[j] * s + im[j] * c];
          re[j] = re[i] - r;
          im[j] = im[i] - q;
          re[i] += r;
          im[i] += q;
        }
      }
    }
    return Float32Array.from({ length: N / 2 + 2 }, (_, i) => (i > N / 2 ? 0 : (re[i] * re[i] + im[i] * im[i]) / (N * N * 0.09)));
  }

  /** The voice's tone in hertz, or 0 when there is none, as in an "s". */
  private toneOf(): number {
    const x = this.last;
    const from = 324;
    const match: number[] = [];
    let [best, at, own] = [0, 0, 0];
    for (let i = from; i < N; i += 2) own += x[i] * x[i];
    for (let lag = 40; lag <= 230; lag++) {
      let [both, other] = [0, 0];
      for (let i = from; i < N; i += 2) {
        both += x[i] * x[i - lag];
        other += x[i - lag] * x[i - lag];
      }
      match[lag] = both / Math.sqrt(own * other + 1e-9);
      if (match[lag] > best) [best, at] = [match[lag], lag];
    }
    if (best < 0.55) return 0;
    // The first good match, not a multiple of it.
    for (let lag = 41; lag < at; lag++) if (match[lag] > best * 0.93 && match[lag] > match[lag - 1] && match[lag] >= match[lag + 1]) return RATE / lag;
    return RATE / at;
  }
}
