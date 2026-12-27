import { Injectable } from '@angular/core';

import type { TableLanguage } from './same-minute-text';

export type Seat = 'a' | 'b' | 'c' | 'd' | 'e';
/** Where each person sits, in degrees from straight ahead. */
export const SEATS: readonly { id: Seat; angle: number }[] = [
  { id: 'a', angle: -78 },
  { id: 'b', angle: -40 },
  { id: 'c', angle: 0 },
  { id: 'd', angle: 40 },
  { id: 'e', angle: 78 },
];

export interface Line { at: number; seat: Seat; text: string }

/** How loud a person or the room is when someone sits closer to one of them. As before, everything is 1. */
const NEAR = 1.7;
const FAR = 0.22;
const RATE = 48_000;

interface Table { gains: Map<Seat | 'room', GainNode>; sources: AudioBufferSourceNode[] }

/**
 * The sound of the table. The minute is mixed once, before anyone listens, and `playMinute` takes no
 * settings: both times play that one buffer, so a difference can only come from the listener. Only
 * `sitCloser`, afterwards, changes the mix.
 */
@Injectable({ providedIn: 'root' })
export class TableSound {
  private context: AudioContext | null = null;
  private voices = new Map<Seat | 'room', AudioBuffer>();
  private minute: AudioBuffer | null = null;
  private stopping: (() => void) | null = null;
  private table: Table | null = null;
  private startedAt = 0;
  lines: readonly Line[] = [];

  /** Loads the voices and mixes the minute. */
  async prepare(lang: TableLanguage): Promise<void> {
    this.stop();
    this.minute = null;
    const from = `lab/same-minute/${lang}`;
    const get = async (name: string) => {
      const answer = await fetch(`${from}/${name}`);
      if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
      return answer;
    };
    const reader = new OfflineAudioContext(1, 1, RATE);
    const names = [...SEATS.map((s) => s.id), 'room'] as const;
    const [script, ...loaded] = await Promise.all([
      get('lines.json').then((a) => a.json() as Promise<{ seconds: number; lines: Line[] }>),
      ...names.map(async (n) => [n, await reader.decodeAudioData(await (await get(`${n}.mp3`)).arrayBuffer())] as const),
    ]);
    const voices = new Map<Seat | 'room', AudioBuffer>(loaded);
    const mixer = new OfflineAudioContext(2, Math.ceil(script.seconds * RATE), RATE);
    for (const s of this.lay(mixer, voices).sources) s.start();
    const minute = await mixer.startRendering();
    this.voices = voices;
    this.lines = script.lines;
    this.minute = minute;
  }

  get seconds(): number {
    return this.minute?.duration ?? 0;
  }

  /** Browsers allow sound only after a click, so this is called from one. */
  private open(): AudioContext {
    this.context ??= new AudioContext();
    void this.context.resume();
    return this.context;
  }

  /** Puts everyone in their place around the listener, in a small room. */
  private lay(ctx: BaseAudioContext, voices: Map<Seat | 'room', AudioBuffer>): Table {
    const out = ctx.createGain();
    out.gain.value = 0.55; // leaves room for everyone speaking at once, and for sitting closer
    out.connect(ctx.destination);
    const echo = ctx.createConvolver();
    echo.normalize = false;
    echo.buffer = smallRoom(ctx);
    echo.connect(out);
    const gains = new Map<Seat | 'room', GainNode>();
    const sources: AudioBufferSourceNode[] = [];
    for (const [who, buffer] of voices) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      source.connect(gain);
      const seat = SEATS.find((s) => s.id === who);
      if (seat) {
        const a = (seat.angle * Math.PI) / 180;
        const place = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', positionX: Math.sin(a), positionY: 0, positionZ: -Math.cos(a) });
        gain.connect(place).connect(out);
        gain.connect(echo);
      } else {
        gain.connect(out);
      }
      gains.set(who, gain);
      sources.push(source);
    }
    return { gains, sources };
  }

  /** Plays the minute. True when it was heard to the end, false when it was stopped. */
  playMinute(): Promise<boolean> {
    this.stop();
    const ctx = this.open();
    const source = ctx.createBufferSource();
    source.buffer = this.minute;
    source.connect(ctx.destination);
    return new Promise((done) => {
      source.onended = () => {
        this.stopping = null;
        done(true);
      };
      this.stopping = () => {
        source.onended = null;
        source.stop();
        done(false);
      };
      // A breath of silence first, while the room goes dark.
      source.start(ctx.currentTime + 1.2);
    });
  }

  /** Sits closer to one person, or back in the middle (null). Plays from `at`, or goes on from where it is. */
  sitCloser(who: Seat | null, at?: number): void {
    const ctx = this.open();
    if (!this.table || at !== undefined) {
      this.stop();
      this.table = this.lay(ctx, this.voices);
      const from = at ?? 0;
      for (const s of this.table.sources) {
        s.loop = true;
        s.start(0, from);
      }
      this.startedAt = ctx.currentTime - from;
      this.stopping = () => {
        for (const s of this.table?.sources ?? []) s.stop();
        this.table = null;
      };
    }
    for (const [id, gain] of this.table.gains) gain.gain.setTargetAtTime(who === null ? 1 : id === who ? NEAR : FAR, ctx.currentTime, 0.12);
  }

  /** Where in the minute the table is now, in seconds. */
  position(): number {
    return this.table && this.context ? Math.max(0, this.context.currentTime - this.startedAt) % this.seconds : 0;
  }

  stop(): void {
    this.stopping?.();
    this.stopping = null;
  }

  /** A glass on the left, then one on the right. */
  check(): void {
    const ctx = this.open();
    [-1, 1].forEach((side, i) => {
      const at = ctx.currentTime + 0.1 + i * 1.1;
      const place = new StereoPannerNode(ctx, { pan: side });
      place.connect(ctx.destination);
      for (const [hz, loud] of [[2100, 0.12], [3170, 0.06], [4980, 0.03]]) {
        const tone = new OscillatorNode(ctx, { frequency: hz });
        const gain = new GainNode(ctx, { gain: 0 });
        gain.gain.setValueAtTime(loud, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.8);
        tone.connect(gain).connect(place);
        tone.start(at);
        tone.stop(at + 0.8);
      }
    });
  }
}

/** The echo of a small room: noise that dies away, the same every time. */
function smallRoom(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * 0.3);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  let seed = 11;
  for (let ch = 0; ch < 2; ch++) {
    const x = buffer.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      seed = (seed * 48_271) % 2_147_483_647;
      x[i] = i < ctx.sampleRate * 0.008 ? 0 : (seed / 1_073_741_823.5 - 1) * 0.012 * Math.exp((-5 * i) / n);
    }
  }
  return buffer;
}
