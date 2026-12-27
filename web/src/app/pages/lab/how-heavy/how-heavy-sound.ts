import { Injectable, signal } from '@angular/core';

import type { ThingId } from './how-heavy-weight';

/**
 * Every sound is made here, from noise and simple tones: no recordings, no downloads. Wood creaks as you
 * pull, the room goes duller the harder you strain, and a thing that falls back lands with its weight.
 */
@Injectable({ providedIn: 'root' })
export class HeavySound {
  readonly on = signal(true);
  private context: AudioContext | null = null;
  private master!: GainNode;
  private room!: BiquadFilterNode;
  private roomGain!: GainNode;
  private groan!: GainNode;
  private groanTone!: OscillatorNode;
  private noise!: AudioBuffer;

  start(): void {
    if (typeof AudioContext === 'undefined') return;
    if (!this.context) this.build(new AudioContext());
    void this.context!.resume();
  }

  stop(): void {
    void this.context?.close();
    this.context = null;
  }

  toggle(): void {
    this.on.update((on) => !on);
    if (this.context) this.master.gain.setTargetAtTime(this.on() ? 0.8 : 0, this.context.currentTime, 0.05);
  }

  /** Called as long as something moves. `strain` runs from 0 to 1, `weight` is the thing being held. */
  pulling(strain: number, weight: number, daylight: number, dt: number): void {
    const c = this.context;
    if (!c) return;
    const load = strain * weight;
    this.room.frequency.setTargetAtTime(200 + 2200 * daylight * (1 - 0.9 * load), c.currentTime, 0.2);
    this.roomGain.gain.setTargetAtTime(0.012 + 0.02 * daylight, c.currentTime, 0.4);
    this.groan.gain.setTargetAtTime(load > 0.05 ? 0.09 * load : 0, c.currentTime, 0.12);
    this.groanTone.frequency.setTargetAtTime(62 - 24 * weight + 14 * strain, c.currentTime, 0.1);
    // Wood gives in small slips, more of them the closer it is to letting go.
    if (load > 0.08 && Math.random() < dt * (3 + 22 * load)) this.burst(420 + 500 * Math.random(), 9, 0.02 + 0.03 * Math.random(), 0.35 * load + 0.05);
  }

  landed(force: number): void {
    this.tone(95 - 40 * force, 38, 0.18 + 0.3 * force, 0.15 + 0.6 * force);
    this.burst(260, 0.8, 0.07, 0.1 + 0.35 * force);
  }

  curtain(): void {
    this.burst(1500, 0.6, 0.7, 0.1);
  }

  /** What each thing sounds like once it's picked up. */
  awake(id: ThingId): void {
    if (id === 'phone') for (const at of [0, 0.22]) this.tone(172, 168, 0.13, 0.2, at, 'triangle');
    if (id === 'kettle') this.burst(2600, 0.8, 1.6, 0.09);
    if (id === 'letter') for (const at of [0, 0.09, 0.2]) this.burst(3200 - 5000 * at, 1.2, 0.07, 0.16, at);
    if (id === 'shoes') for (const at of [0, 0.26]) this.tone(120, 60, 0.09, 0.4, at);
    if (id === 'own') for (const at of [0, 0.14]) this.burst(520 + 1200 * at, 3, 0.08, 0.35, at);
  }

  private build(c: AudioContext): void {
    this.context = c;
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.master = new GainNode(c, { gain: this.on() ? 0.8 : 0 });
    this.master.connect(c.destination);

    this.room = new BiquadFilterNode(c, { type: 'lowpass', frequency: 200 });
    this.roomGain = new GainNode(c, { gain: 0 });
    const air = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true });
    air.connect(this.room).connect(this.roomGain).connect(this.master);
    air.start();

    this.groan = new GainNode(c, { gain: 0 });
    this.groanTone = new OscillatorNode(c, { type: 'sawtooth', frequency: 50 });
    this.groanTone.connect(new BiquadFilterNode(c, { type: 'lowpass', frequency: 260 })).connect(this.groan).connect(this.master);
    this.groanTone.start();
  }

  private burst(frequency: number, q: number, seconds: number, gain: number, after = 0): void {
    const c = this.context;
    if (!c) return;
    const at = c.currentTime + after;
    const source = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true });
    source.connect(new BiquadFilterNode(c, { type: 'bandpass', frequency, Q: q })).connect(this.fade(c, gain, at, seconds)).connect(this.master);
    source.start(at, Math.random());
    source.stop(at + seconds + 0.05);
  }

  private tone(from: number, to: number, seconds: number, gain: number, after = 0, type: OscillatorType = 'sine'): void {
    const c = this.context;
    if (!c) return;
    const at = c.currentTime + after;
    const source = new OscillatorNode(c, { type, frequency: from });
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(this.fade(c, gain, at, seconds)).connect(this.master);
    source.start(at);
    source.stop(at + seconds + 0.05);
  }

  private fade(c: AudioContext, gain: number, at: number, seconds: number): GainNode {
    const node = new GainNode(c, { gain: 0 });
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(gain, at + Math.min(0.015, seconds / 4));
    node.gain.exponentialRampToValueAtTime(0.0005, at + seconds);
    return node;
  }
}
