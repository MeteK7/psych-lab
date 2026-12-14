import { computed, signal } from '@angular/core';

import { clue, othersNeeded } from './worlds-data';

/** The page's moments (docs/cs3-experience-proposal.md §14): the first reading, exploring, deciding, the close. */
export type Moment = 'first' | 'explore' | 'decide' | 'close';
export type WorldsDirection = 'sides' | 'if-true';

/**
 * What the viewer has done on the Lab page: held in signals only, never saved or sent, forgotten on
 * leaving or starting again. Shared by the page and its parts, so each direction reads the same answers.
 */
export class WorldsState {
  readonly moment = signal<Moment>('first');
  /** The first reading: a story id. */
  readonly first = signal<string | null>(null);
  readonly certainty = signal<number | null>(null);

  // Direction A, "Possible sides".
  /** Stories opened so far, in the order opened. */
  readonly opened = signal<string[]>([]);
  /** The story open now on the side you can't see. */
  readonly open = signal<string | null>(null);
  /** Clues tried so far, in order; the last is the one shown. */
  readonly tried = signal<string[]>([]);

  // Direction C, "If it were true…".
  /** Signs the viewer would expect if their reading were true. */
  readonly signs = signal<string[]>([]);
  /** Other stories compared, in the order added. */
  readonly compared = signal<string[]>([]);

  /** Asked (either direction): the replies that might come are shown. */
  readonly asked = signal(false);

  // Deciding and the close.
  readonly find = signal<string | null>(null);
  readonly when = signal<string | null>(null);
  readonly then = signal<string | null>(null);
  /** The second certainty rating: kept as CS3 has it (measurement is decided separately). */
  readonly after = signal<number | null>(null);

  /** How many other stories the viewer is asked to open or compare (§8). */
  readonly needed = computed(() => othersNeeded(this.certainty()));
  readonly othersOpened = computed(() => this.opened().filter((id) => id !== this.first()));
  /** A: their own story and enough others opened, so the clues come. */
  readonly seenEnough = computed(() => this.opened().includes(this.first() ?? '') && this.othersOpened().length >= this.needed());
  /** C: at least one sign, and enough other stories compared. */
  readonly comparedEnough = computed(() => this.signs().length > 0 && this.compared().length >= this.needed());
  /** The clue shown now: the last tried. */
  readonly clue = computed(() => {
    const t = this.tried();
    return t.length ? clue(t[t.length - 1]) : null;
  });

  restart(): void {
    this.moment.set('first');
    this.first.set(null);
    this.certainty.set(null);
    this.opened.set([]);
    this.open.set(null);
    this.tried.set([]);
    this.signs.set([]);
    this.compared.set([]);
    this.asked.set(false);
    this.find.set(null);
    this.when.set(null);
    this.then.set(null);
    this.after.set(null);
  }
}
