import { Injectable } from '@angular/core';

import { RATE, WINDOW, joined } from './guide-ears';
import type { PageLanguage } from './guide-text';

/** The voice program on this computer (voice/voice.py). Nothing is ever sent anywhere else to be heard or read aloud. */
export const VOICE_URL = 'http://127.0.0.1:8141';

export interface Recording {
  /** Ends it, and gives the sound as Whisper needs it. */
  stop(): Promise<ArrayBuffer>;
  /** Ends it and throws it away. */
  cancel(): void;
}

/** Hands over the microphone's sound in pieces of 32 ms, from the browser's own sound thread. */
const EAR = `registerProcessor('guide-ear', class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(${WINDOW}); this.at = 0; }
  process([[sound]]) {
    for (const s of sound ?? []) {
      this.piece[this.at++] = s;
      if (this.at === ${WINDOW}) { this.port.postMessage(this.piece); this.piece = new Float32Array(${WINDOW}); this.at = 0; }
    }
    return true;
  }
});`;

/**
 * A Conversation Guide (Lab only): the microphone, the loudspeaker and the voice program. Sound is held in
 * memory only. Specs provide a fake in its place.
 */
@Injectable({ providedIn: 'root' })
export class VoiceDevice {
  /** While the voice program is still starting, this waits for it. */
  async ready(): Promise<boolean> {
    try {
      return (await fetch(`${VOICE_URL}/health`, { cache: 'no-store' })).ok;
    } catch {
      return false;
    }
  }

  async record(): Promise<Recording> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const release = () => stream.getTracks().forEach((t) => t.stop());
    const pieces: Blob[] = [];
    try {
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => pieces.push(e.data);
      const ended = new Promise<void>((done) => (recorder.onstop = () => done()));
      recorder.start();
      const end = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      return {
        stop: async () => {
          end();
          await ended;
          release();
          return toWav(await new Blob(pieces, { type: recorder.mimeType }).arrayBuffer());
        },
        cancel: () => {
          end();
          release();
        },
      };
    } catch (e) {
      release();
      throw e;
    }
  }

  /**
   * Listens until it's stopped: `heard` gets each 32 ms of sound and how likely it is to be speech, in order.
   * `lost` is called once if the microphone or the voice program goes away. The browser is asked to take
   * out the sound it plays itself, so that the Guide doesn't hear its own voice. `piece` gets each piece
   * at once, before the voice program has judged it.
   */
  async listen(heard: (sound: Float32Array, likely: number) => void, lost: () => void, piece?: (sound: Float32Array) => void): Promise<{ stop(): void }> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const over = new AbortController();
    let context: AudioContext | undefined;
    const stop = () => {
      over.abort();
      stream.getTracks().forEach((t) => t.stop());
      if (context && context.state !== 'closed') void context.close();
    };
    const gone = () => {
      if (over.signal.aborted) return;
      stop();
      lost();
    };
    try {
      context = new AudioContext({ sampleRate: RATE });
      const url = URL.createObjectURL(new Blob([EAR], { type: 'text/javascript' }));
      await context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const ear = new AudioWorkletNode(context, 'guide-ear', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
      const name = crypto.randomUUID();
      const waiting: Float32Array[] = [];
      let busy = false;
      // One request at a time keeps the order. If the computer is slow, the next one carries more.
      const judge = async () => {
        if (busy) return;
        busy = true;
        try {
          while (waiting.length >= 3 && !over.signal.aborted) {
            const pieces = waiting.splice(0);
            const { speech } = (await (await this.post(`listen/${name}`, 'application/octet-stream', pcmOf(joined(pieces)), over.signal)).json()) as { speech: number[] };
            for (let k = 0; k < pieces.length && !over.signal.aborted; k++) heard(pieces[k], speech[k]);
          }
        } catch {
          gone();
        } finally {
          busy = false;
        }
      };
      ear.port.onmessage = (e: MessageEvent<Float32Array>) => {
        piece?.(e.data);
        waiting.push(e.data);
        void judge();
      };
      stream.getAudioTracks()[0].onended = gone;
      context.createMediaStreamSource(stream).connect(ear);
      await context.resume();
      return { stop };
    } catch (e) {
      stop();
      throw e;
    }
  }

  /** The words in a recording, or '' when there were none. */
  async hear(wav: ArrayBuffer, lang: PageLanguage, signal: AbortSignal): Promise<string> {
    const r = await this.post(`hear/${lang}`, 'audio/wav', wav, signal);
    return ((await r.json()) as { text: string }).text;
  }

  /** One sentence, read aloud. */
  async say(text: string, lang: PageLanguage, signal: AbortSignal): Promise<Blob> {
    return (await this.post(`say/${lang}`, 'application/json', JSON.stringify({ text }), signal)).blob();
  }

  /** Plays it to the end, or until it's stopped. `piece` gets each 32 ms of it while it's heard, and `begins` the whole sound once it can be heard. */
  async play(sound: Blob, signal: AbortSignal, piece?: (sound: Float32Array) => void, begins?: (wav: DataView) => void): Promise<void> {
    const wav = piece && new DataView(await sound.arrayBuffer());
    const url = URL.createObjectURL(sound);
    const audio = new Audio(url);
    const stop = () => audio.pause();
    let next = 0;
    // Only what has been played, as a microphone would hear it. After a hold-up, it goes on from now.
    const hand = (wav: DataView) => {
      const now = Math.floor(((audio.currentTime + 0.016) * RATE) / WINDOW);
      for (next = Math.max(next, now - 4); next < now; next++) piece!(pieceOf(wav, next));
    };
    const meter = wav && setInterval(() => audio.paused || hand(wav), 16);
    try {
      await new Promise<void>((done, failed) => {
        audio.onended = () => done();
        if (wav && begins) audio.addEventListener('playing', () => signal.aborted || begins(wav), { once: true });
        audio.onerror = () => failed(new Error('the sound could not be played'));
        signal.addEventListener('abort', () => (stop(), done()), { once: true });
        if (signal.aborted) return done();
        audio.play().catch((e: unknown) => (signal.aborted ? done() : failed(e)));
      });
    } finally {
      clearInterval(meter);
      URL.revokeObjectURL(url);
    }
  }

  private async post(path: string, type: string, body: BodyInit, signal: AbortSignal): Promise<Response> {
    const r = await fetch(`${VOICE_URL}/${path}`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': type }, body, signal });
    if (!r.ok) throw new Error(`the voice program answered ${r.status}`);
    return r;
  }
}

/** A recording as one channel of 16,000 samples a second. */
async function toWav(recorded: ArrayBuffer): Promise<ArrayBuffer> {
  const context = new AudioContext();
  const decoded = await context.decodeAudioData(recorded).finally(() => void context.close());
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * 16_000)), 16_000);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  return wavOf((await offline.startRendering()).getChannelData(0), 16_000);
}

/** The 32 ms piece with this number from a 16-bit recording, as a microphone would give it. */
export function pieceOf(wav: DataView, number: number): Float32Array {
  const step = wav.getUint32(24, true) / RATE;
  const length = (wav.byteLength - 44) >> 1;
  return Float32Array.from({ length: WINDOW }, (_, i) => {
    const from = Math.floor((number * WINDOW + i) * step);
    const to = Math.max(from + 1, Math.floor((number * WINDOW + i + 1) * step));
    let sum = 0;
    for (let k = from; k < Math.min(to, length); k++) sum += wav.getInt16(44 + k * 2, true) / 32_768;
    return sum / (to - from);
  });
}

function pcmOf(samples: Float32Array): ArrayBuffer {
  return wavOf(samples, RATE).slice(44);
}

export function wavOf(samples: Float32Array, rate: number): ArrayBuffer {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  word(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  word(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32_767), true));
  return v.buffer as ArrayBuffer;
}
