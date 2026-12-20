import { computed, signal } from '@angular/core';

import type { Message, Shown } from './voice';
import { MAX_TURNS } from './voice';
import type { TurnRequest } from './voice-turn';

/**
 * CS3 voice (Lab only): the conversation's state, held in memory only. At most three replies, plus one
 * clarifying question; the person can stop at any time. A heavy scope ends the conversation and drops
 * everything said: the page then shows only its own safety wording.
 */
export type Phase = 'start' | 'talk' | 'waiting' | 'heavy' | 'ended';
export type Ending = 'closed' | 'turns' | 'stopped' | 'limit';

export interface Entry {
  who: 'person' | 'voice';
  text: string;
  /** For the voice's replies: whether this one offered the other exercise. */
  cs1?: boolean;
}

export class VoiceFlow {
  readonly phase = signal<Phase>('start');
  readonly entries = signal<readonly Entry[]>([]);
  /** The reply the next request asks for: 1 to 3. */
  readonly turn = signal(1);
  readonly clarified = signal(false);
  readonly keep = signal('');
  readonly ending = signal<Ending | null>(null);
  /** Why the last request brought no reply, if it didn't. */
  readonly fallback = signal<Extract<Shown, { kind: 'fallback' }>['why'] | null>(null);

  readonly started = computed(() => this.entries().length > 0);
  /** The person's last message has no reply yet: after a failed request, only trying again makes sense. */
  readonly unanswered = computed(() => this.entries().at(-1)?.who === 'person');

  /** The request for the next reply, from the conversation as it stands. */
  request(): TurnRequest {
    const messages: Message[] = this.entries().map((e) => ({ who: e.who, text: e.text }));
    return { messages, turn: this.turn(), clarified: this.clarified() };
  }

  /** The person's message: added, and the request for a reply returned. */
  send(text: string): TurnRequest | null {
    const t = text.trim();
    if (!t || (this.phase() !== 'start' && this.phase() !== 'talk')) return null;
    this.entries.update((e) => [...e, { who: 'person', text: t }]);
    this.fallback.set(null);
    this.phase.set('waiting');
    return this.request();
  }

  /** Sending the same conversation again, after a reply that didn't come. */
  retry(): TurnRequest | null {
    const last = this.entries().at(-1);
    if (this.phase() !== 'talk' || !this.fallback() || last?.who !== 'person') return null;
    this.fallback.set(null);
    this.phase.set('waiting');
    return this.request();
  }

  /** The reply, or why there is none. Returns the person's message when it couldn't be sent, to put back in the box. */
  receive(shown: Shown): string | undefined {
    if (this.phase() !== 'waiting') return undefined;
    if (shown.kind === 'heavy') {
      this.entries.set([]);
      this.phase.set('heavy');
      return undefined;
    }
    if (shown.kind !== 'reply' || typeof shown.reply !== 'string' || !shown.reply.trim()) {
      const why = shown.kind === 'fallback' ? shown.why : 'malformed';
      this.fallback.set(why);
      if (why === 'limit' || why === 'refused') {
        this.end('limit');
        return undefined;
      }
      if (why === 'invalid') {
        const last = this.entries().at(-1)!;
        this.entries.update((e) => e.slice(0, -1));
        this.phase.set(this.entries().length ? 'talk' : 'start');
        return last.text;
      }
      this.phase.set('talk');
      return undefined;
    }
    this.entries.update((e) => [...e, { who: 'voice', text: shown.reply, cs1: shown.scope === 'cs1' }]);
    // The first unclear reply is a clarifying question: it doesn't use up a turn.
    if (shown.scope === 'unclear' && !this.clarified() && !shown.close) {
      this.clarified.set(true);
      this.phase.set('talk');
      return undefined;
    }
    if (shown.close || this.turn() >= MAX_TURNS) {
      this.keep.set(shown.close ? (shown.keep ?? '').trim() : '');
      this.end(shown.close ? 'closed' : 'turns');
      return undefined;
    }
    this.turn.update((n) => n + 1);
    this.phase.set('talk');
    return undefined;
  }

  stop(): void {
    if (this.phase() === 'talk' || this.phase() === 'waiting') this.end('stopped');
  }

  private end(why: Ending): void {
    this.ending.set(why);
    this.phase.set('ended');
  }

  /** Everything said is dropped. */
  reset(): void {
    this.entries.set([]);
    this.turn.set(1);
    this.clarified.set(false);
    this.keep.set('');
    this.ending.set(null);
    this.fallback.set(null);
    this.phase.set('start');
  }
}
