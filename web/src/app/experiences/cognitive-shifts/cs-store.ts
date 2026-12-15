import { Injectable, signal } from '@angular/core';

import { Answers, NO_ANSWERS } from './cs-not-enough-rules';
import { CausePosition, Column } from './cs-logic';

/** A reading or cause picked from a card, or written by the person ("own"). */
export interface Pick {
  /** Card id, or 'own' for text the person wrote. */
  id: string;
  /** Shown back during the exercise only; never part of any saved record. */
  text: string;
}

export interface Cause extends Pick, CausePosition {}

/**
 * State of a Cognitive shifts exercise across its screens. Provided by the session page, so
 * it lives exactly as long as one exercise. Free text stays here and is never emitted: each
 * step reports card ids, counts and ratings only.
 */
@Injectable()
export class CsStore {
  // CS1 · Other ways to read it
  readonly firstReading = signal<(Pick & { kind: 'self' | 'situation' | 'own' }) | null>(null);
  readonly control = signal<'yes' | 'partly' | 'no' | null>(null);
  /** The step 2 ratings, shown again beside the step 5 ratings of the same reading. */
  readonly beliefBefore = signal<number | null>(null);
  readonly upsetBefore = signal<number | null>(null);
  /** One reading per lens (null = "Nothing comes to mind"). */
  readonly lensReadings = signal<(Pick | null)[]>([]);
  /** Where each reading sits on the fit board: 'first' or a lens index. */
  readonly placements = signal<Record<string, Column>>({});
  readonly noneFit = signal(false);

  // CS2 · Why did it happen?
  readonly setback = signal('');
  readonly causes = signal<Cause[]>([]);

  // CS3 · Not enough to go on: everything chosen or written, for its rules (cs-not-enough-rules.ts).
  readonly cs3 = signal<Answers>(NO_ANSWERS);

  // Change the camera angle (docs/camera-angle-design.md). Everything written stays here.
  readonly camMoment = signal('');
  readonly camUpsetBefore = signal<number | null>(null);
  /** Step 2: what happened and what was felt; empty when skipped or left blank. */
  readonly camOwnEyes = signal('');
  /** Step 3: where the person stopped, 0 (own eyes) to 3 (furthest back). */
  readonly camPosition = signal(0);
  /** Step 4, observer path: the reflection on why. */
  readonly camWatch = signal('');
  /** Step 4: the options ticked, by id. */
  readonly camNoticed = signal<string[]>([]);
  /** Step 4, observer path: "Add your own", its text never saved. */
  readonly camOwnNotice = signal('');
  readonly camControl = signal<'yes' | 'partly' | 'no' | null>(null);
}
