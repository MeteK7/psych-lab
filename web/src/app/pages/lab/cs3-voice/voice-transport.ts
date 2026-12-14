import { Injectable } from '@angular/core';

import type { Shown } from './voice';
import type { TurnRequest } from './voice-turn';
import { RELAY_URL } from './voice-transport-config';

/**
 * CS3 voice (Lab only): the page's one way out, to the local relay on 127.0.0.1. Nothing else on the
 * page sends anything, and nothing is stored. The relay holds the key; the page never sees it. Specs
 * provide a fake in its place.
 */
@Injectable({ providedIn: 'root' })
export class VoiceTransport {
  /** Whether the relay is running, and how many requests it has left; null when it can't be reached. */
  async health(): Promise<{ ok: boolean; left: number } | null> {
    try {
      const r = await fetch(`${RELAY_URL}/health`, { cache: 'no-store' });
      return r.ok ? ((await r.json()) as { ok: boolean; left: number }) : null;
    } catch {
      return null;
    }
  }

  async turn(req: TurnRequest): Promise<Shown> {
    try {
      const r = await fetch(`${RELAY_URL}/turn`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
      const body = (await r.json()) as Shown;
      return body && typeof body === 'object' && 'kind' in body ? body : { kind: 'fallback', why: 'failure' };
    } catch {
      return { kind: 'fallback', why: 'failure' };
    }
  }
}
