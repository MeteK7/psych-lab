import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';

import { fill } from '../../../../content';
import { CardPick } from '../../../experiences/cognitive-shifts/card-pick';
import { offersPlan } from '../../../experiences/cognitive-shifts/cs-logic';
import type { Pick } from '../../../experiences/cognitive-shifts/cs-store';
import { Experience, StepOutcome } from '../../../flow/step-outcome';
import { CS3_SCENE_REQUEST, OPEN_READING, OWN_ADDED, OWN_FIRST, ownFacet } from '../../../scenes/cs3/facets';
import { SIDE_BY_SIDE, mediaMatches } from '../../../shared/page-width';
import { RatingScale } from '../../../shared/rating-scale';
import { VISUAL_SOURCE, VisualRequest, VisualSlot } from '../../../shared/visual';
import { Cs3Step, Cs3V5Store } from './v5-store';
import { Cs3V6Language } from './v6-content';
import { provideV6Visuals } from './v6-source';

/**
 * CS3 v6 in the Lab (docs/cs3-v6-plan.md, approved 2026-12-15 with three amendments): the original five
 * steps, improved. A copy of v5 (`cs-not-enough-v5.ts`, unchanged) with:
 * - less on-screen text, and the explanations moved to "Why this exercise?";
 * - the readings once, as tick boxes, with a line under them that follows the ticks (no Done, no note);
 * - the person's reading, and each reading they tick, as the same small thought beside "You" in the
 *   picture, outside "What happened", which never changes; their own words never go into the picture;
 * - in Step 5, both ratings on one 0–10 line after the second, and one question to take away.
 * The same step ids and result keys as v5. Nothing is saved or sent: the Lab's runner keeps the outcomes
 * in memory only.
 */
@Component({
  selector: 'app-cs-not-enough-v6',
  imports: [CardPick, NgTemplateOutlet, RatingScale, VisualSlot],
  providers: [provideV6Visuals()],
  host: { '[class.split]': 'split()', '[attr.lang]': 'c().language' },
  template: `
    <ng-template #sceneTpl let-request>
      <app-visual-slot class="scene" [request]="request" ratio="960 / 560" />
    </ng-template>
    <ng-template #stageTpl>
      <div class="stage">
        @if (picture(); as request) {
          <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
        }
      </div>
    </ng-template>

    <div class="layout" [class.split]="split()">
      @if (split() && !stageAfter()) {
        <ng-container *ngTemplateOutlet="stageTpl" />
      }
      <div class="content">
        @switch (stage()) {
          @case ('cs3_situation') {
            <p class="safety">{{ c().safety }}</p>
            <fieldset class="choice">
              <legend>{{ c().situation.ask }}</legend>
              @for (scenario of c().situation.scenarios; track scenario.id) {
                <label class="option" [class.chosen]="choice() === scenario.id">
                  <input type="radio" name="cs3-situation" [checked]="choice() === scenario.id" (change)="choice.set(scenario.id)" />
                  <span>{{ scenario.text }}</span>
                </label>
              }
              <label class="option" [class.chosen]="choice() === 'own'">
                <input type="radio" name="cs3-situation" [checked]="choice() === 'own'" (change)="choice.set('own')" />
                <span>{{ c().situation.own_choice }}</span>
              </label>
            </fieldset>
            @if (choice() === 'own') {
              <label class="field">
                <span>{{ c().situation.own_label }}</span>
                <input type="text" maxlength="120" [value]="ownSituation()" (input)="ownSituation.set(value($event))" />
              </label>
            }
            @if (!split() && picture(); as request) {
              <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
            }
            <button class="primary" type="button" [disabled]="!choice() || (choice() === 'own' && !ownSituation().trim())" (click)="submitSituation()">
              {{ c().next_label }}
            </button>
          }
          @case ('cs3_first') {
            @if (!split() && picture(); as request) {
              <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
            }
            <p class="quote">{{ store.scenario()?.text }}</p>
            <app-card-pick [legend]="c().first.ask" [cards]="readings()" [ownChoice]="c().first.own_choice"
                           [ownLabel]="c().first.own_label" [(value)]="pick" />
            <app-rating-scale [item]="c().first.certainty" [(value)]="certainty" />
            <button class="primary" type="button" [disabled]="!pick() || certainty() === null" (click)="submitFirst()">{{ c().next_label }}</button>
          }
          @case ('cs3_fit') {
            @if (!split() && picture(); as request) {
              <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
            }
            <dl class="facts">
              <dt>{{ c().fit.facts_label }}</dt>
              <dd class="fact">{{ store.scenario()?.text }}</dd>
              <dt>{{ c().fit.yours_label }}</dt>
              <dd class="mine">{{ store.cs3First()?.text }}</dd>
            </dl>
            <fieldset class="choice">
              <legend>{{ c().fit.ask }}</legend>
              @for (reading of others(); track reading.id) {
                <label class="check">
                  <input type="checkbox" [checked]="ticked(reading.id)" (change)="toggle(reading.id)" />
                  {{ reading.text }}
                </label>
              }
              @if (store.cs3Own(); as own) {
                <label class="check">
                  <input type="checkbox" checked disabled />
                  {{ own.text }}
                </label>
              }
              <label class="check">
                <input type="checkbox" [checked]="store.cs3SomethingElse()" (change)="store.cs3SomethingElse.set(!store.cs3SomethingElse())" />
                {{ c().fit.something_else }}
              </label>
            </fieldset>
            <p class="fits" role="status" data-v6="fits">{{ fitsLine() }}</p>
            @if (!store.cs3Own()) {
              <form class="own" (submit)="$event.preventDefault(); addOwn()">
                <label class="field">
                  <span>{{ c().fit.own_label }}</span>
                  <input type="text" maxlength="120" [value]="ownText()" (input)="ownText.set(value($event))" />
                </label>
                <button type="submit" [disabled]="!ownText().trim()">{{ c().fit.add }}</button>
              </form>
            }
            <button class="primary" type="button" (click)="submitFit()">{{ c().next_label }}</button>
          }
          @case ('cs3_find') {
            @if (!split() && picture(); as request) {
              <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
            }
            <fieldset class="choice">
              <legend>{{ c().find.ask }}</legend>
              @for (option of c().find.options; track option.id) {
                <label class="option" [class.chosen]="store.cs3Find() === option.id">
                  <input type="radio" name="cs3-find" [value]="option.id" [checked]="store.cs3Find() === option.id"
                         (change)="store.cs3Find.set(option.id)" />
                  <span>{{ option.label }}</span>
                </label>
              }
            </fieldset>
            @if (follow(); as text) {
              <p class="note" role="status">{{ text }}</p>
            }
            <button class="primary" type="button" [disabled]="!store.cs3Find()" (click)="submitFind()">{{ c().next_label }}</button>
          }
          @case ('cs3_after') {
            <p class="quote">{{ say(c().after.reading, { reading: store.cs3First()?.text ?? '' }) }}</p>
            <app-rating-scale [item]="c().after.certainty" [(value)]="certainty" />
            <!-- Shown only after rating, so the earlier number doesn't pull the new answer towards it. -->
            @if (compared(); as both) {
              <div class="compare" role="status" data-v6="compare">
                <!-- Both answers on one 0–10 line: the words beside it say the same, so it is hidden from assistive technology. -->
                <svg class="line" viewBox="0 0 440 64" aria-hidden="true" focusable="false">
                  <line x1="20" y1="34" x2="420" y2="34" class="track" />
                  @for (n of points; track n) {
                    <line [attr.x1]="x(n)" y1="29" [attr.x2]="x(n)" y2="39" class="tick" />
                  }
                  <text x="20" y="58" text-anchor="middle">0</text>
                  <text x="420" y="58" text-anchor="middle">10</text>
                  <circle [attr.cx]="x(both.before)" cy="34" r="8" class="before" />
                  <circle [attr.cx]="x(both.now)" cy="34" r="5" class="now" />
                  <text [attr.x]="x(both.before)" y="16" text-anchor="middle">{{ c().after.before }}</text>
                  @if (both.now !== both.before) {
                    <text [attr.x]="x(both.now)" y="58" text-anchor="middle">{{ c().after.now }}</text>
                  }
                </svg>
                <p class="numbers">{{ say(c().after.before_now, { before: both.before, now: both.now }) }}</p>
                <p>{{ c().after.sentence }}</p>
              </div>
              @if (!split() && picture(); as request) {
                <ng-container *ngTemplateOutlet="sceneTpl; context: { $implicit: request }" />
              }
              <p class="take" data-v6="take"><strong>{{ c().after.take_label }}</strong> {{ c().after.take }}</p>
              @if (plan()) {
                <p class="note">{{ c().after.plan_prompt }}</p>
              }
            }
            <button class="primary" type="button" [disabled]="certainty() === null" (click)="finish()">{{ c().finish_label }}</button>
          }
        }
      </div>
      @if (split() && stageAfter()) {
        <ng-container *ngTemplateOutlet="stageTpl" />
      }
    </div>
  `,
  styles: `
    .safety { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .quote { font-size: 1.1rem; }
    .choice { border: 0; padding: 0; margin: 0 0 1rem; }
    .choice legend { font-weight: 600; margin-bottom: 0.5rem; }
    .option { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.6rem 0.75rem; margin-bottom: 0.5rem;
              border: 1px solid var(--border); border-radius: 8px; cursor: pointer; }
    .option.chosen { border-color: var(--accent); border-width: 2px; padding: calc(0.6rem - 1px) calc(0.75rem - 1px); }
    .option input { margin-top: 0.25rem; }
    .check { display: flex; gap: 0.5rem; align-items: flex-start; margin-bottom: 0.4rem; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem; max-width: 32rem; }
    .field input { padding: 0.4rem; font: inherit; }
    .own { display: flex; gap: 0.75rem; align-items: flex-end; flex-wrap: wrap; margin-bottom: 0.75rem; }
    .own .field { margin-bottom: 0; }
    .facts { margin: 0 0 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--border); border-radius: 8px;
             background: color-mix(in srgb, var(--text) 4%, transparent); }
    .facts dt { font-weight: 600; font-size: 0.95rem; }
    .facts dd { margin: 0 0 0.4rem; }
    .facts dd:last-child { margin-bottom: 0; }
    .fact { font-size: 1.05rem; }
    .mine { color: var(--muted); }
    .fits { margin: -0.25rem 0 1rem; font-weight: 600; }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .compare { border-left: 4px solid var(--accent); padding-left: 0.75rem; margin-bottom: 1rem; }
    .compare p { margin: 0 0 0.4rem; }
    .line { display: block; width: min(100%, 28rem); height: auto; margin: 0 0 0.25rem; color: var(--text); }
    .line .track, .line .tick { stroke: currentColor; stroke-width: 1.5; }
    .line text { fill: currentColor; font-size: 13px; }
    .line .before { fill: none; stroke: var(--accent); stroke-width: 2.5; }
    .line .now { fill: var(--accent); }
    .take { margin: 0 0 1rem; }
    .scene { display: block; width: min(100%, max(887px, calc((100vh - 16rem) * 12 / 7))); max-width: none; margin: 0 auto 1rem; }
    :host(.split), .layout.split { display: contents; }
    .split > .content { grid-column: 1; grid-row: 4; min-width: 0; }
    .split > .stage { grid-column: 2; grid-row: 1 / 5; align-self: start; position: sticky; top: 1rem; }
    .split .scene { width: 100%; margin: 0 0 1rem; }
    .split > .content > :first-child { margin-top: 0; }
    @media (forced-colors: active) {
      .line .before { stroke: CanvasText; }
      .line .now { fill: CanvasText; }
    }
  `,
})
export class CsNotEnoughV6 implements Experience {
  readonly stage = input.required<Cs3Step>();
  readonly completed = output<StepOutcome>();

  private readonly language = inject(Cs3V6Language, { optional: true }) ?? new Cs3V6Language();
  protected readonly c = this.language.content;
  protected readonly store = inject(Cs3V5Store);
  private readonly source = inject(VISUAL_SOURCE);

  protected readonly choice = signal<string | null>(null);
  protected readonly ownSituation = signal('');
  protected readonly pick = signal<Pick | null>(null);
  protected readonly certainty = signal<number | null>(null);
  protected readonly ownText = signal('');
  protected readonly points = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  protected readonly readings = computed(
    () => this.c().situation.scenarios.find((s) => s.id === this.store.scenario()?.id)?.readings ?? this.c().situation.own_readings,
  );
  protected readonly others = computed(() => this.readings().filter((r) => r.id !== this.store.cs3First()?.id));
  /** The line under the tick boxes: how many readings what happened fits, as the person sees it, theirs included. */
  protected readonly fitsLine = computed(() => {
    const n = this.store.cs3Fits().length + (this.store.cs3Own() ? 1 : 0) + 1;
    return n > 1 ? fill(this.c().fit.fits_some, { n }) : this.c().fit.fits_none;
  });
  protected readonly follow = computed(() => this.c().find.options.find((o) => o.id === this.store.cs3Find())?.follow);
  protected readonly plan = computed(() => offersPlan(this.store.cs3Find()));
  /** Both ratings, once the second is given. */
  protected readonly compared = computed(() => {
    const now = this.certainty();
    const before = this.store.cs3CertaintyBefore();
    return now === null || before === null ? null : { before, now };
  });

  protected readonly pictured = this.store.cs3Pictured;
  private readonly wide = mediaMatches(SIDE_BY_SIDE, inject(DestroyRef));
  protected readonly split = computed(() => this.wide() && (this.stage() === 'cs3_situation' || this.pictured()));
  protected readonly stageAfter = computed(() => this.stage() === 'cs3_situation' || this.stage() === 'cs3_after');

  /**
   * The readings held as thoughts beside "You", by id, in order: the first reading, then each one ticked in
   * the list's order, the person's added one, and "something I haven't thought of". Ids only: their own
   * readings are `own_first` and `own_added`, which the picture names by caption.
   */
  private readonly thoughts = computed(() => {
    const first = this.store.cs3First();
    if (!first) return [];
    return [
      first.id === 'own' ? OWN_FIRST : first.id,
      ...this.others().filter((r) => this.ticked(r.id)).map((r) => r.id),
      ...(this.store.cs3Own() ? [OWN_ADDED] : []),
      ...(this.store.cs3SomethingElse() ? [OPEN_READING] : []),
    ];
  });

  /** What this step asks the picture for, in closed words only; null where none belongs (Step 5 before its rating). */
  protected readonly picture = computed<VisualRequest | null>(
    (): VisualRequest | null => {
      const situation = this.stage() === 'cs3_situation' ? this.choice() : this.store.scenario()?.id;
      if (!situation || !this.c().situation.scenarios.some((s) => s.id === situation)) return null;
      const own = ownFacet(this.store.cs3First()?.id === 'own', this.store.cs3Own() !== null);
      const find = this.store.cs3Find();
      const thoughts = this.thoughts().join(',');
      switch (this.stage()) {
        case 'cs3_situation':
          return { scene: CS3_SCENE_REQUEST, facets: { situation, phase: 'event' } };
        case 'cs3_first': {
          // The reading picked, as a thought, as soon as it is picked.
          const pick = this.pick();
          const mine = pick?.id === 'own';
          const held: Record<string, string> = pick ? { own: ownFacet(mine, false), thoughts: mine ? OWN_FIRST : pick.id } : {};
          return { scene: CS3_SCENE_REQUEST, facets: { situation, phase: 'event', ...held } };
        }
        case 'cs3_fit':
          return { scene: CS3_SCENE_REQUEST, facets: { situation, phase: 'explore', own, thoughts } };
        case 'cs3_find':
          return { scene: CS3_SCENE_REQUEST, facets: { situation, phase: 'step', own, ...(find ? { find } : {}) } };
        case 'cs3_after':
          return this.certainty() === null ? null : { scene: CS3_SCENE_REQUEST, facets: { situation, phase: 'close', own, thoughts } };
        default:
          return null;
      }
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  protected x(n: number): number {
    return 20 + n * 40;
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected say(text: string, values: Record<string, string | number>): string {
    return fill(text, values);
  }

  protected ticked(id: string): boolean {
    return this.store.cs3Fits().includes(id);
  }

  private provenance(): { visual_source?: string } {
    return this.pictured() ? { visual_source: this.source.id } : {};
  }

  protected toggle(id: string): void {
    this.store.cs3Fits.update((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  }

  protected addOwn(): void {
    const text = this.ownText().trim();
    if (!text) return;
    this.store.cs3Own.set({ id: 'own', text });
    this.ownText.set('');
  }

  private done(result: Record<string, unknown>): void {
    this.completed.emit({ result });
  }

  protected submitSituation(): void {
    const id = this.choice();
    if (!id) return;
    const scenario = this.c().situation.scenarios.find((s) => s.id === id);
    this.store.scenario.set(scenario ? { id, text: scenario.text } : { id: 'own', text: this.ownSituation().trim() });
    this.done({ scenario: scenario ? id : 'own', ...this.provenance() });
  }

  protected submitFirst(): void {
    const pick = this.pick();
    if (!pick) return;
    this.store.cs3First.set(pick);
    this.store.cs3CertaintyBefore.set(this.certainty());
    this.completed.emit({ result: { first: pick.id, ...this.provenance() }, ratings: { cs3_certainty_pre: this.certainty()! } });
  }

  protected submitFit(): void {
    const order = this.others().map((r) => r.id);
    this.done({
      fits: order.filter((id) => this.ticked(id)),
      own_added: this.store.cs3Own() !== null,
      something_else: this.store.cs3SomethingElse(),
      ...this.provenance(),
    });
  }

  protected submitFind(): void {
    this.done({ choice: this.store.cs3Find(), ...this.provenance() });
  }

  protected finish(): void {
    this.completed.emit({
      result: { ...this.provenance() },
      ratings: { cs3_certainty_post: this.certainty()! },
      next: this.plan() ? { label: this.c().after.plan_link, exercise: 'action_bridge' } : undefined,
    });
  }
}
