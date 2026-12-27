import { Injectable } from '@angular/core';

import type { PageLanguage } from './guide-text';

/** The voice program on this computer (voice/voice.py). Nothing is ever sent anywhere else to be heard or read aloud. */
export const VOICE_URL = 'http://127.0.0.1:8141';

export interface Recording {
  /** Ends it, and gives the sound as Whisper needs it. */
  stop(): Promise<ArrayBuffer>;
  /** Ends it and throws it away. */
  cancel(): void;
}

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

  /** The words in a recording, or '' when there were none. */
  async hear(wav: ArrayBuffer, lang: PageLanguage, signal: AbortSignal): Promise<string> {
    const r = await this.post(`hear/${lang}`, 'audio/wav', wav, signal);
    return ((await r.json()) as { text: string }).text;
  }

  /** One sentence, read aloud. */
  async say(text: string, lang: PageLanguage, signal: AbortSignal): Promise<Blob> {
    return (await this.post(`say/${lang}`, 'application/json', JSON.stringify({ text }), signal)).blob();
  }

  /** Plays it to the end, or until it's stopped. */
  async play(sound: Blob, signal: AbortSignal): Promise<void> {
    const url = URL.createObjectURL(sound);
    const audio = new Audio(url);
    const stop = () => audio.pause();
    try {
      await new Promise<void>((done, failed) => {
        audio.onended = () => done();
        audio.onerror = () => failed(new Error('the sound could not be played'));
        signal.addEventListener('abort', () => (stop(), done()), { once: true });
        if (signal.aborted) return done();
        audio.play().catch((e: unknown) => (signal.aborted ? done() : failed(e)));
      });
    } finally {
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
