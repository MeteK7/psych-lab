import { Component, computed, input } from '@angular/core';

import { fill } from '../../../../content';
import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import { RatingScale } from '../../../shared/rating-scale';
import { FIND, KEEP, KEEP_HEADING, THEN, WHEN, closingLines, offersBound, story } from './worlds-data';
import { WorldsState } from './worlds-state';

/**
 * Deciding (docs/cs3-experience-proposal.md §7, §12.6), shared by both directions: CS3's four choices
 * and their follow-ups, unchanged, and after "wait" or "leave it" one optional bounded step.
 */
@Component({
  selector: 'app-worlds-decide',
  styles: `
    :host { display: block; }
    .choice { border: 0; padding: 0; margin: 0 0 1rem; }
    .choice legend { font-weight: 600; margin-bottom: 0.5rem; }
    .option { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.55rem 0.7rem; margin-bottom: 0.45rem;
              border: 1px solid var(--border); border-radius: 8px; cursor: pointer; }
    .option.chosen { border-color: var(--accent); border-width: 2px; padding: calc(0.55rem - 1px) calc(0.7rem - 1px); }
    .option input { margin-top: 0.25rem; }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .decide { color: var(--muted); }
    .bound { border: 1px solid var(--border); border-radius: 8px; padding: 0.6rem 0.75rem; margin: 0.75rem 0; }
    .bound legend { font-weight: 600; }
    .bound p { margin: 0.2rem 0 0.5rem; color: var(--muted); }
    .sentence { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
    select { font: inherit; }
  `,
  template: `
    <p class="decide">{{ find.decide }}</p>
    <fieldset class="choice">
      <legend>{{ find.ask }}</legend>
      @for (o of find.options; track o.id) {
        <label class="option" [class.chosen]="state().find() === o.id">
          <input type="radio" name="worlds-find" [checked]="state().find() === o.id" (change)="choose(o.id)" [attr.data-worlds]="'find-' + o.id" />
          <span>{{ o.label }}</span>
        </label>
      }
    </fieldset>
    @if (follow(); as text) { <p class="note" role="status">{{ text }}</p> }
    @if (bound()) {
      <fieldset class="bound" data-worlds="bound">
        <legend>Give it a limit, if you like</legend>
        <p>Optional.</p>
        <div class="sentence">
          <span>If nothing’s changed by</span>
          <select [value]="state().when() ?? ''" (change)="state().when.set($any($event.target).value || null)" aria-label="By when" data-worlds="when">
            <option value="">…</option>
            @for (w of when; track w) { <option [value]="w">{{ w }}</option> }
          </select>
          <span>, I’ll</span>
          <select [value]="state().then() ?? ''" (change)="state().then.set($any($event.target).value || null)" aria-label="Then I'll" data-worlds="then">
            <option value="">…</option>
            @for (t of then; track t) { <option [value]="t">{{ t }}</option> }
          </select>
          <span>.</span>
        </div>
      </fieldset>
    }
  `,
})
export class WorldsDecide {
  readonly state = input.required<WorldsState>();
  protected readonly find = FIND;
  protected readonly when = WHEN;
  protected readonly then = THEN;
  protected readonly follow = computed(() => FIND.options.find((o) => o.id === this.state().find())?.follow);
  protected readonly bound = computed(() => offersBound(this.state().find()));

  protected choose(id: string): void {
    const s = this.state();
    s.find.set(id);
    if (!offersBound(id)) {
      s.when.set(null);
      s.then.set(null);
    }
  }
}

/**
 * The close (§7, §12.6): the person's own path, the second certainty rating kept as CS3 has it
 * (measurement is decided separately, §10), and the two questions. Nothing is saved.
 */
@Component({
  selector: 'app-worlds-close',
  imports: [RatingScale],
  styles: `
    :host { display: block; }
    .lines p { font-size: 1.05rem; margin: 0 0 0.4rem; }
    .path { margin: 0.75rem 0; padding: 0.6rem 0.8rem; border: 1px solid var(--border); border-radius: 8px; }
    .path h3, .keep h3 { font-size: 1rem; margin: 0 0 0.3rem; }
    .path ul { margin: 0; padding-left: 1.2rem; }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .note p { margin: 0 0 0.4rem; }
    .keep ol { margin: 0; padding-left: 1.25rem; }
    .muted { color: var(--muted); }
  `,
  template: `
    <div class="lines" data-worlds="close-lines">
      @for (l of lines(); track l) { <p>{{ l }}</p> }
    </div>
    <section class="path" aria-labelledby="worlds-path">
      <h3 id="worlds-path">What you did</h3>
      <ul>
        @for (p of path(); track p) { <li>{{ p }}</li> }
      </ul>
    </section>
    <p class="quote">{{ say(after.reading, { reading: reading() }) }}</p>
    <app-rating-scale [item]="after.certainty" [value]="state().after()" (valueChange)="state().after.set($event)" />
    <p>{{ after.no_direction }}</p>
    @if (state().after() !== null) {
      <div class="note" role="status">
        <p>{{ say(after.compared, { before: state().certainty() ?? 0, now: state().after() ?? 0 }) }}</p>
        <p>{{ after.compared_means }}</p>
      </div>
    }
    <section class="keep" aria-labelledby="worlds-keep">
      <h3 id="worlds-keep">{{ keepHeading }}</h3>
      <ol>@for (q of keep; track q) { <li>{{ q }}</li> }</ol>
    </section>
    <p class="muted">In the Lab, nothing is saved: starting again forgets it.</p>
  `,
})
export class WorldsClose {
  readonly state = input.required<WorldsState>();
  /** What the person did, in their direction's terms. */
  readonly path = input.required<string[]>();
  protected readonly after = CS_NOT_ENOUGH_V5.after;
  protected readonly keep = KEEP;
  protected readonly keepHeading = KEEP_HEADING;
  protected readonly lines = computed(() => closingLines(this.state().find(), this.state().first()));
  protected readonly reading = computed(() => {
    const f = this.state().first();
    return f ? story(f).reading : '';
  });

  protected say(text: string, values: Record<string, string | number>): string {
    return fill(text, values);
  }
}
