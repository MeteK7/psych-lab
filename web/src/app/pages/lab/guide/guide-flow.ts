import { computed, signal } from '@angular/core';

import type { GuideRequest, Message, Note, Shown, Suggestion } from './guide';
import { mayGoBack, momentsIn } from './guide-tries';

export type Problem = Extract<Shown, { kind: 'none' }>['why'];

/**
 * A Conversation Guide (Lab only): the conversation's state, held in memory only. It has no set length
 * and no stages. The person can always write, also after a reply that didn't come. The support panel
 * opens by itself only when the Guide signals suicide, self-harm, a medical emergency, or a credible danger
 * to someone else, or when the second check finds one the Guide missed (guide-check.ts). It doesn't for a
 * blocked message: that could be about abuse, and someone may see the screen. The page then points to
 * the button instead. Nothing said is ever dropped, except when the person starts again or leaves.
 */
export class GuideFlow {
  readonly messages = signal<readonly Message[]>([]);
  readonly waiting = signal(false);
  /** Why the last message brought no reply, if it didn't. */
  readonly problem = signal<Problem | null>(null);
  readonly supportOpen = signal(false);
  /** The person stopped a rehearsal: told to the Guide with their next message. */
  private readonly stopped = signal(false);
  /** The line in a practice the person is about to answer again, by its place in the conversation. */
  readonly again = signal<number | null>(null);
  /** Counts conversations, so a reply to an earlier one is ignored. */
  private round = 0;

  /** The person has said something. The page's greeting alone isn't a conversation yet. */
  readonly started = computed(() => this.messages().some((m) => m.who === 'person'));
  readonly hasReply = computed(() => this.messages().some((m) => m.who === 'guide' && !m.greeting));
  /** Who the Guide is playing now, or ''. */
  readonly playing = computed(() => {
    const all = this.messages();
    const again = this.again();
    if (again !== null) return all[again].playing ?? '';
    if (this.stopped()) return '';
    const last = [...all].reverse().find((m) => m.who === 'guide' || m.again !== undefined);
    return (last?.again !== undefined ? all[last.again] : last)?.playing ?? '';
  });
  /** What the person can go back to, during a practice or after it. */
  readonly moments = computed(() => momentsIn(this.messages()));
  readonly canGoBack = computed(() => mayGoBack(this.messages()));

  /** The page's greeting comes first. Another one takes its place, until the person has said something. */
  greet(text: string): void {
    if (!this.started()) this.messages.set([{ who: 'guide', text, greeting: true }]);
  }

  /** Adds the person's message. False when there is nothing to send, or a reply is on its way. */
  say(text: string): boolean {
    const t = text.trim();
    if (!t || this.waiting()) return false;
    const again = this.again();
    this.messages.update((m) => [...m, { who: 'person', text: t, ...(again !== null ? { again } : this.stopped() ? { stopped: true } : {}) }]);
    if (again !== null) {
      this.again.set(null);
      this.stopped.set(false);
    }
    return true;
  }

  /** Back to a line in a practice: the person's next message answers it again. Nothing said before is dropped. */
  goBack(line: number): void {
    if (this.waiting() || !this.canGoBack() || !this.messages()[line]?.playing) return;
    this.again.set(line);
  }

  /** The request for the Guide's next reply, and the conversation it belongs to. */
  ask(notes: readonly Note[]): { req: GuideRequest; round: number } {
    this.problem.set(null);
    this.waiting.set(true);
    return { req: { task: 'reply', messages: [...this.messages()], notes: [...notes] }, round: this.round };
  }

  /** False when it came too late to be shown. */
  receive(shown: Shown, round: number): boolean {
    if (round !== this.round || !this.waiting()) return false;
    this.waiting.set(false);
    if (shown.kind === 'reply') {
      this.messages.update((m) => [...m, { who: 'guide', text: shown.text, ...(shown.playing ? { playing: shown.playing } : {}), ...(shown.support ? { support: true } : {}), ...(shown.danger ? { danger: shown.danger } : {}), ...(shown.prepared ? { prepared: true } : {}) }]);
      this.stopped.set(false);
      if (shown.support) this.supportOpen.set(true);
      return true;
    }
    const why = shown.kind === 'none' ? shown.why : 'failure';
    this.problem.set(why);
    if (why === 'blocked') this.markLast(true);
    return true;
  }

  /** Trying again sends a blocked message as it was written. */
  retry(): void {
    this.markLast(false);
  }

  /** Marks the person's last message as blocked, or takes the mark off. */
  private markLast(blocked: boolean): void {
    this.messages.update((all) => {
      const last = all.at(-1);
      if (last?.who !== 'person') return all;
      const { blocked: _, ...rest } = last;
      return [...all.slice(0, -1), blocked ? { ...rest, blocked } : rest];
    });
  }

  stopPlaying(): void {
    this.again.set(null);
    if (this.playing()) this.stopped.set(true);
  }

  /** Everything said is dropped. */
  reset(): void {
    this.round++;
    this.messages.set([]);
    this.waiting.set(false);
    this.problem.set(null);
    this.supportOpen.set(false);
    this.stopped.set(false);
    this.again.set(null);
  }

  /** The request for suggested notes, from the conversation as it stands. */
  askForNotes(notes: readonly Note[]): { req: GuideRequest; round: number } {
    return { req: { task: 'notes', messages: [...this.messages()], notes: [...notes] }, round: this.round };
  }

  /** Suggestions for this conversation, or undefined when they came too late or not at all. */
  suggestions(shown: Shown, round: number): Suggestion[] | 'late' | 'none' {
    if (round !== this.round) return 'late';
    return shown.kind === 'notes' ? shown.notes : 'none';
  }
}
