import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, input, signal, viewChild } from '@angular/core';

import { CS_NOT_ENOUGH } from '../../../../content';
import { CsNotEnough } from '../../../experiences/cognitive-shifts/cs-not-enough';
import { CsStore } from '../../../experiences/cognitive-shifts/cs-store';
import { STEP_NAMES } from '../../../flow/conditions';
import { StepOutcome } from '../../../flow/step-outcome';
import { PageWidth, SIDE_BY_SIDE, mediaMatches } from '../../../shared/page-width';
import { CsNotEnoughV6 } from './cs-not-enough-v6';
import { CS3_STEPS, Cs3V6Language } from './v6-content';

/** The runner's own words around the steps, as the session page has them; Turkish for the Lab only. */
const CHROME = {
  en: { stop: 'Stop the exercise', complete: 'Exercise complete', stopped: 'Exercise stopped', again: 'Start again', next: 'In the app, a link here leads on to:' },
  tr: { stop: 'Egzersizi durdur', complete: 'Egzersiz tamamlandı', stopped: 'Egzersiz durduruldu', again: 'Baştan başla', next: 'Uygulamada burada şuna giden bir bağlantı var:' },
} as const;

/**
 * Runs CS3's five steps on a Lab page the way the session page does (one component, recreated for each
 * step; the picture beside the steps from 1600px), with one difference: nothing is saved or sent. Each
 * step's outcome is held in memory only, and dropped on "Start again" or leaving the page.
 * `current` runs the live component (v5), unchanged; `improved` runs v6.
 */
@Component({
  selector: 'app-cs3-lab-runner',
  imports: [CsNotEnough, CsNotEnoughV6],
  providers: [CsStore],
  template: `
    <div class="steps" [class.wide]="wide()">
      <h1>{{ title() }}</h1>
      @if (finished(); as end) {
        <section>
          <h2 tabindex="-1" #focusTarget>{{ end === 'completed' ? chrome().complete : chrome().stopped }}</h2>
          @if (next(); as label) {
            <p>{{ chrome().next }} <strong>{{ label }}</strong></p>
          }
          <button type="button" (click)="again()">{{ chrome().again }}</button>
        </section>
      } @else {
        <h2 tabindex="-1" #focusTarget>{{ stepTitle() }}</h2>
        @for (s of [step()]; track s) {
          @if (version() === 'current') {
            <app-cs-not-enough [stage]="s" (completed)="onCompleted($event)" />
          } @else {
            <app-cs-not-enough-v6 [stage]="s" (completed)="onCompleted($event)" />
          }
        }
        <button type="button" class="stop" (click)="stop()">{{ chrome().stop }}</button>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    h1 { margin-top: 0; }
    h2 { font-size: 1.15rem; }
    .stop { display: block; margin-top: 1.5rem; }
    .steps.wide {
      display: grid; grid-template-columns: minmax(0, 46fr) minmax(0, 54fr);
      grid-template-rows: auto auto auto 1fr auto; column-gap: 2rem; align-items: start;
    }
    .steps.wide > * { grid-column: 1; }
    .steps.wide > h1 { grid-row: 1; }
    .steps.wide > h2 { grid-row: 2; }
    .steps.wide > .stop { grid-row: 5; }
  `,
})
export class Cs3LabRunner {
  readonly version = input.required<'current' | 'improved'>();

  private readonly store = inject(CsStore);
  private readonly language = inject(Cs3V6Language, { optional: true }) ?? new Cs3V6Language();
  private readonly injector = inject(Injector);
  private readonly focusTarget = viewChild<ElementRef<HTMLElement>>('focusTarget');

  /** The current version is the live exercise, English only; the improved one follows the page's language. */
  private readonly lang = computed(() => (this.version() === 'current' ? 'en' : this.language.lang()));
  protected readonly chrome = computed(() => CHROME[this.lang()]);
  protected readonly title = computed(() => (this.version() === 'current' ? 'Not enough to go on' : this.language.content().title));
  protected readonly index = signal(0);
  protected readonly step = computed(() => CS3_STEPS[this.index()]);
  protected readonly stepTitle = computed(() => (this.version() === 'current' ? STEP_NAMES[this.step()] : this.language.content().steps[this.step()]));
  protected readonly finished = signal<'completed' | 'stopped' | null>(null);
  protected readonly next = signal<string | null>(null);
  /** The outcomes, in memory only: what a recording mode would keep, for the Lab spec to compare. */
  readonly outcomes = signal<StepOutcome[]>([]);

  private readonly sideBySide = mediaMatches(SIDE_BY_SIDE, inject(DestroyRef));
  protected readonly wide = computed(() => this.sideBySide() && !this.finished() && (this.step() === 'cs3_situation' || this.store.cs3Pictured()));

  // The shell's column widens while the picture sits beside the steps, as on the session page.
  private readonly pageWidth = inject(PageWidth);
  private readonly widen = effect(() => this.pageWidth.stage.set(this.wide()));
  private readonly narrowOnClose = inject(DestroyRef).onDestroy(() => this.pageWidth.stage.set(false));

  protected onCompleted(outcome: StepOutcome): void {
    this.outcomes.update((all) => [...all, outcome]);
    if (this.index() + 1 >= CS3_STEPS.length) {
      this.next.set(outcome.next?.label ?? null);
      this.finished.set('completed');
    } else {
      this.index.update((i) => i + 1);
    }
    this.focusSoon();
  }

  protected stop(): void {
    this.finished.set('stopped');
    this.focusSoon();
  }

  protected again(): void {
    this.store.scenario.set(null);
    this.store.cs3First.set(null);
    this.store.cs3CertaintyBefore.set(null);
    this.store.cs3Fits.set([]);
    this.store.cs3SomethingElse.set(false);
    this.store.cs3Own.set(null);
    this.store.cs3Find.set(null);
    this.outcomes.set([]);
    this.next.set(null);
    this.index.set(0);
    this.finished.set(null);
    this.focusSoon();
  }

  private focusSoon(): void {
    afterNextRender(() => this.focusTarget()?.nativeElement.focus(), { injector: this.injector });
  }
}

/** The live content's version, for the page's description. */
export const CURRENT_VERSION = CS_NOT_ENOUGH.version;
