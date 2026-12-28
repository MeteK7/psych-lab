import { Injectable, inject, signal } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';

import type { Suggestion } from '../pages/lab/guide/guide';
import type { GuideFlow } from '../pages/lab/guide/guide-flow';
import type { GuideText, PageLanguage } from '../pages/lab/guide/guide-text';
import type { Relay } from '../pages/lab/guide/guide-transport';

/** Where "Leave quickly" goes: an ordinary page that says nothing about this one. */
export const EXIT_TO = 'https://www.google.com/';
export const GUIDE_URL = '/lab/guide';

/** A conversation as it was when the person opened an exercise from it. */
export interface OpenConversation {
  flow: GuideFlow;
  lang: PageLanguage;
  /** The page's words, so the exercise page doesn't load the Guide's texts itself. */
  t: GuideText;
  /** What was in the writing box, not sent. */
  draft: string;
  /** The draft now holds something from the exercise. */
  brought: boolean;
  /** The draft holds words that were spoken, not yet sent. */
  heard: boolean;
  /** They were talking rather than writing. The microphone is off until they ask for it again. */
  talk: boolean;
  relay: Relay | null | undefined;
  suggestions: readonly Suggestion[];
  notesOpen: boolean;
  inTurkiye: boolean;
}

/**
 * Keeps one conversation with the Guide while an exercise opened from it is on screen
 * (docs/conversation-guide-exercises.md). In memory only: a reload, leaving, or going anywhere but back
 * drops it. The exercise doesn't know about it, and the Guide learns nothing from the exercise: at most,
 * the person puts their own words in the writing box, where they can still change or delete them.
 */
@Injectable({ providedIn: 'root' })
export class GuideVisit {
  readonly open = signal<OpenConversation | null>(null);

  keep(conversation: OpenConversation): void {
    this.open.set(conversation);
  }

  /** The conversation, handed back to the Guide's page. */
  take(): OpenConversation | null {
    const c = this.open();
    this.open.set(null);
    return c;
  }

  drop(): void {
    this.open()?.flow.reset();
    this.open.set(null);
  }

  /** Puts the person's own words from an exercise below what they had already written. Nothing is sent. */
  bring(exercise: string, words: string): void {
    this.open.update((c) => c && { ...c, brought: true, draft: [c.draft.trim(), `${c.t.fromExercise(exercise)} ${words}`].filter(Boolean).join('\n\n') });
  }

  /** Leaving the exercise: back to the conversation at once, anywhere else only after asking. */
  mayLeave(to: string): boolean {
    const c = this.open();
    if (!c || to.split(/[?#]/)[0] === GUIDE_URL) return true;
    if (c.flow.started() && !confirm(c.t.leave)) return false;
    this.drop();
    return true;
  }

  /** Replaces the page at once, without asking. The conversation is dropped first. */
  goTo = (url: string): void => location.replace(url);
  leaveQuickly(): void {
    this.drop();
    this.goTo(EXIT_TO);
  }
}

export const leavingExercise: CanDeactivateFn<unknown> = (_page, _route, _from, to) => inject(GuideVisit).mayLeave(to.url);
