import { Injectable } from '@angular/core';

import type { GuideRequest, Shown } from './guide';
import { FREE } from './guide';
import { CHECK_WAIT_MS, checkedAnswer } from './guide-check';
import { madeUpProvider } from './guide-made-up';
import { RELAY_URL } from './guide-transport-config';

const NONE = { system: '', version: 'made-up' };

export interface Relay {
  ok: boolean;
  /** Requests left before the relay stops answering. */
  left: number;
  /** The relay runs with made-up replies: no AI is connected. */
  madeUp: boolean;
}

/**
 * A Conversation Guide (Lab only): the page's one way out, to the local relay on 127.0.0.1. The relay
 * holds the key; the page never sees it. Without a relay, made-up replies are written on the page itself
 * and nothing is sent. Specs provide a fake in its place.
 */
@Injectable({ providedIn: 'root' })
export class GuideTransport {
  async health(): Promise<Relay | null> {
    try {
      const r = await fetch(`${RELAY_URL}/health`, { cache: 'no-store' });
      return r.ok ? ((await r.json()) as Relay) : null;
    } catch {
      return null;
    }
  }

  async ask(req: GuideRequest): Promise<Shown> {
    try {
      const r = await fetch(`${RELAY_URL}/ask`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
      const body = (await r.json()) as Shown;
      return body && typeof body === 'object' && 'kind' in body ? body : { kind: 'none', why: 'failure' };
    } catch {
      return { kind: 'none', why: 'failure' };
    }
  }

  async madeUp(req: GuideRequest): Promise<Shown> {
    return (await checkedAnswer(req, { provider: madeUpProvider(400), instruction: NONE, spend: FREE, today: '', check: { instruction: NONE, timeoutMs: CHECK_WAIT_MS } })).shown;
  }
}
