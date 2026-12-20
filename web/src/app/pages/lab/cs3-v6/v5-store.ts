import { Injectable, computed, signal } from '@angular/core';

import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import type { Pick } from '../../../experiences/cognitive-shifts/cs-store';

/** The five steps of CS3's earlier versions (v5 and v6). The live exercise (v7) has its own six (flow/conditions.ts). */
export type Cs3Step = 'cs3_situation' | 'cs3_first' | 'cs3_fit' | 'cs3_find' | 'cs3_after';
export const CS3_STEPS: readonly Cs3Step[] = ['cs3_situation', 'cs3_first', 'cs3_fit', 'cs3_find', 'cs3_after'];

/** v5's step names, as the app showed them. */
export const V5_STEP_NAMES: Record<Cs3Step, string> = {
  cs3_situation: 'An unclear situation',
  cs3_first: 'Your first reading',
  cs3_fit: 'Could these explain it?',
  cs3_find: 'Can you find out?',
  cs3_after: 'Your first reading, looked at again',
};

/** The state of CS3's earlier versions across their steps, in the Lab. Free text stays here and is never emitted. */
@Injectable()
export class Cs3V5Store {
  readonly scenario = signal<Pick | null>(null);
  /** One of CS3's six situations, the ones with a picture; a situation the person describes has none. */
  readonly cs3Pictured = computed(() => CS_NOT_ENOUGH_V5.situation.scenarios.some((s) => s.id === this.scenario()?.id));
  readonly cs3First = signal<Pick | null>(null);
  /** The step 2 rating, shown again beside the step 5 rating of the same reading. */
  readonly cs3CertaintyBefore = signal<number | null>(null);
  /** Ids of the readings ticked as "could also explain what happened". */
  readonly cs3Fits = signal<string[]>([]);
  readonly cs3SomethingElse = signal(false);
  /** The person's own extra reading; its text is never saved. */
  readonly cs3Own = signal<Pick | null>(null);
  readonly cs3Find = signal<string | null>(null);
}
