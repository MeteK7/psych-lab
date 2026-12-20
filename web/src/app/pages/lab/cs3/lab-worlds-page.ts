import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import { RatingScale } from '../../../shared/rating-scale';
import { AppEnvironment } from '../../../shared/app-environment';
import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { NO_REPLY_MEANING } from '../../../scenes/cs3/meanings';
import { altText } from '../../../scenes/cs3/situation';
import { composeInPlace } from '../../../scenes/in-place';
import { WorldsClose, WorldsDecide } from './worlds-close';
import { OBSERVED, STORIES, UNCOMFORTABLE, clue, story } from './worlds-data';
import { composeWorlds } from './worlds-figure';
import { WorldsCompare, WorldsIfTrue } from './worlds-if-true';
import { WorldsSides } from './worlds-sides';
import { Moment, WorldsDirection, WorldsState } from './worlds-state';

const NONE: Values = {};

/** What happened, as CS3's own scene draws it: direction C's grounding, unchanged in every moment. */
const EVENT = composeInPlace(NO_REPLY_MEANING, { phase: 'event', shown: [], focus: null }, altText(NO_REPLY_MEANING, { phase: 'event', shown: [], focus: null }));

const HEADINGS: Record<Moment, string> = {
  first: 'The moment',
  explore: 'Not enough to go on',
  decide: 'Is it worth finding out?',
  close: 'Where you’ve got to',
};

/**
 * Visual Lab, CS3 experience prototypes (2026-12-12; docs/cs3-experience-proposal.md §14): one
 * situation, "A friend hasn't replied", in two interaction concepts to be judged with the review
 * rubric (§11): A, "Possible sides", and C, "If it were true…". Both share the first moment, the
 * adaptive rules (§8), deciding with a bounded "leave it open" (§7), and the close, with the second
 * certainty rating kept as CS3 has it (§10). Nothing is saved or sent. Development only.
 */
@Component({
  selector: 'app-lab-worlds-page',
  imports: [RatingScale, InteractiveFigure, RouterLink, WorldsSides, WorldsIfTrue, WorldsCompare, WorldsDecide, WorldsClose],
  styleUrls: ['../lab.css'],
  styles: `
    .layout { display: grid; grid-template-columns: 26rem minmax(0, 1fr); gap: 1.75rem; align-items: start; margin-top: 1rem;
              width: min(1460px, calc(100vw - 3rem)); position: relative; left: 50%; transform: translateX(-50%); }
    @media (max-width: 1399px) {
      .layout { grid-template-columns: minmax(0, 1fr); width: min(1000px, calc(100vw - 3rem)); }
      .layout .stage { position: static; }
    }
    .tools { display: flex; gap: 1.25rem; flex-wrap: wrap; align-items: end; margin: 0.75rem 0 0; }
    .tools label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.9rem; }
    select { font: inherit; }
    .step-head { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; margin-bottom: 0.5rem; }
    .step-head h2 { font-size: 1.1rem; margin: 0; }
    .stage { position: sticky; top: 1rem; }
    .quote { font-size: 1.1rem; }
    .soft { color: var(--muted); }
    .choice { border: 0; padding: 0; margin: 0 0 1rem; }
    .choice legend { font-weight: 600; margin-bottom: 0.5rem; }
    .option { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.55rem 0.7rem; margin-bottom: 0.45rem;
              border: 1px solid var(--border); border-radius: 8px; cursor: pointer; }
    .option.chosen { border-color: var(--accent); border-width: 2px; padding: calc(0.55rem - 1px) calc(0.7rem - 1px); }
    .option input { margin-top: 0.25rem; }
    .buttons { display: flex; gap: 0.75rem; margin-top: 1rem; }
    details { margin-top: 0.5rem; }
    details table { border-collapse: collapse; font-size: 0.9rem; margin-top: 0.5rem; }
    details th, details td { border: 1px solid var(--border); padding: 0.3rem 0.5rem; text-align: left; vertical-align: top; }
  `,
  template: `
    <h1>CS3 · Not enough to go on: two ways to experience it</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Prototypes for review (<code>docs/cs3-experience-proposal.md</code>). One situation, two interaction concepts; judge them against today’s CS3 with the rubric in §11.</p>
      <ul class="notes muted">
        <li><strong>A, Possible sides:</strong> open possible stories behind a moment that stays the same, then try what you could find out and watch which stories each clue moves.</li>
        <li><strong>C, If it were true…:</strong> say what you’d expect to notice if your reading were true, then compare other possible stories and see where those signs would show anyway.</li>
        <li>Both: the adaptive rules of §8 (start at 0–3 sure to see the shorter path), deciding with a bounded “leave it open”, and the close, with the second certainty rating kept as CS3 has it. Nothing is saved or sent. <a routerLink="/lab">Back to the Visual Lab</a></li>
      </ul>
      <details>
        <summary>For reviewers: what each possible story means, and how each clue bears on it</summary>
        <table>
          <thead><tr><th>Story</th><th>In this story…</th>@for (c of clueIds; track c) { <th>{{ clueName(c) }}</th> }</tr></thead>
          <tbody>
            @for (s of stories; track s.id) {
              <tr><td>{{ s.reading }}</td><td>{{ s.definition }}</td>@for (c of clueIds; track c) { <td>{{ fitName(c, s.id) }}</td> }</tr>
            }
          </tbody>
        </table>
      </details>
      <div class="tools">
        <label>Direction
          <select (change)="chooseDirection($any($event.target).value)" data-worlds="direction">
            <option value="sides" [selected]="direction() === 'sides'">A, Possible sides</option>
            <option value="if-true" [selected]="direction() === 'if-true'">C, If it were true…</option>
          </select>
        </label>
        <label>Scheme
          <select (change)="scheme.set($any($event.target).value)" data-worlds="scheme">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <button type="button" (click)="restart()" data-worlds="restart">Start again</button>
      </div>

      <div class="layout">
        <section aria-labelledby="worlds-step">
          <div class="step-head">
            <h2 id="worlds-step" tabindex="-1">{{ heading() }}</h2>
            @if (s.moment() !== 'first') { <button type="button" (click)="back()" data-worlds="back">Back</button> }
          </div>
          @switch (s.moment()) {
            @case ('first') {
              <p class="quote">{{ observed }}</p>
              <p class="soft">{{ uncomfortable }}</p>
              <fieldset class="choice">
                <legend>What’s your first thought about what it means? Pick the reading that’s closest:</legend>
                @for (r of stories; track r.id) {
                  <label class="option" [class.chosen]="s.first() === r.id">
                    <input type="radio" name="worlds-first" [checked]="s.first() === r.id" (change)="s.first.set(r.id)" [attr.data-worlds]="'first-' + r.id" />
                    <span>{{ r.reading }}</span>
                  </label>
                }
              </fieldset>
              <app-rating-scale [item]="certaintyItem" [value]="s.certainty()" (valueChange)="s.certainty.set($event)" />
              <div class="buttons">
                <button class="primary" type="button" [disabled]="!s.first() || s.certainty() === null" (click)="go('explore')" data-worlds="next">Next</button>
              </div>
            }
            @case ('explore') {
              @if (direction() === 'sides') {
                <app-worlds-sides [state]="s" />
              } @else {
                <app-worlds-if-true [state]="s" />
              }
              <div class="buttons">
                <button class="primary" type="button" [disabled]="!explored()" (click)="go('decide')" data-worlds="next">Next</button>
              </div>
            }
            @case ('decide') {
              <app-worlds-decide [state]="s" />
              <div class="buttons">
                <button class="primary" type="button" [disabled]="!s.find()" (click)="go('close')" data-worlds="next">Next</button>
              </div>
            }
            @case ('close') {
              <app-worlds-close [state]="s" [path]="path()" />
            }
          }
        </section>

        <div class="stage">
          <!-- C: the comparison is the direction's centre, so it comes first; CS3's own picture grounds it below. -->
          @if (direction() === 'if-true' && s.moment() !== 'first') {
            <app-worlds-compare [state]="s" />
          }
          @for (key of [direction() + scheme()]; track key) {
            <div class="panel" [class]="scheme()">
              <app-vis-interactive [composed]="figure()" [values]="none" controlledBy="native" [scheme]="scheme()" data-worlds="figure" />
            </div>
          }
          <p class="alt"><span class="muted">Text alternative (draft wording, for review):</span> <span data-worlds="alt">{{ figure().text['alt'] }}</span></p>
          @if (problems().length) {
            <ul class="problems" aria-label="Validation problems">@for (p of problems(); track p) { <li>{{ p }}</li> }</ul>
          }
        </div>
      </div>
    }
  `,
})
export class LabWorldsPage {
  protected readonly env = inject(AppEnvironment);
  private readonly injector = inject(Injector);
  protected readonly s = new WorldsState();
  protected readonly direction = signal<WorldsDirection>('sides');
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly none = NONE;
  protected readonly stories = STORIES;
  protected readonly observed = OBSERVED;
  protected readonly uncomfortable = UNCOMFORTABLE;
  protected readonly certaintyItem = CS_NOT_ENOUGH_V5.first.certainty;
  protected readonly clueIds = ['reread', 'online', 'group', 'swamped', 'unread'];

  protected readonly heading = computed(() => (this.s.moment() === 'explore' ? (this.direction() === 'sides' ? 'Possible sides' : 'If it were true…') : HEADINGS[this.s.moment()]));

  /** A: the picture of both sides; C: CS3's own picture of what happened, unchanged. */
  protected readonly figure = computed(() => (this.direction() === 'sides' ? composeWorlds({ open: this.s.open(), clue: this.s.clue() }) : EVENT));
  protected readonly problems = computed(() => {
    const f = this.figure();
    return [...validateScene(f.scene, lookupOf(f)), ...spacingWarnings(f.scene, lookupOf(f))];
  });

  /** Enough explored to move on: A, enough stories opened and a clue tried; C, enough stories compared. */
  protected readonly explored = computed(() => (this.direction() === 'sides' ? this.s.seenEnough() && this.s.tried().length > 0 : this.s.comparedEnough()));

  /** What the person did, for the close, in their direction's terms. */
  protected readonly path = computed(() => {
    const s = this.s;
    const names = (ids: readonly string[]) => ids.map((id) => story(id).short).join(', ');
    const found = s.find() ? FIND_WORDS[s.find()!] : '';
    const bound = s.when() && s.then() ? `If nothing’s changed by ${s.when()}, you’ll ${s.then()}.` : '';
    if (this.direction() === 'sides') {
      const tried = [...new Set(s.tried())].map((id) => clue(id).label);
      return [`You opened ${s.opened().length} possible stories: ${names(s.opened())}.`, tried.length ? `You tried: ${tried.join('; ')}.` : '', found, bound].filter(Boolean);
    }
    const signs = s.signs().map((id) => `I’d expect ${clue(id).expect}`);
    return [`You checked ${signs.length} sign${signs.length === 1 ? '' : 's'} against ${s.compared().length} other possible stor${s.compared().length === 1 ? 'y' : 'ies'}: ${names(s.compared())}.`, s.asked() ? 'You looked at what asking might bring.' : '', found, bound].filter(Boolean);
  });

  protected clueName(id: string): string {
    return clue(id).label;
  }

  protected fitName(clueId: string, storyId: string): string {
    const words: Record<string, string> = { out: 'rules out', more: 'informative, more expected', less: 'informative, less expected', 'more-weak': 'weak, more expected', 'less-weak': 'weak, less expected', same: 'inconclusive' };
    return words[clue(clueId).fits[storyId] ?? 'same'];
  }

  protected go(m: Moment): void {
    this.s.moment.set(m);
    if (m === 'close') this.s.after.set(null);
    afterNextRender(() => document.getElementById('worlds-step')?.focus(), { injector: this.injector });
  }

  protected back(): void {
    const order: Moment[] = ['first', 'explore', 'decide', 'close'];
    this.go(order[Math.max(0, order.indexOf(this.s.moment()) - 1)]);
  }

  /** Another direction starts again: the two are judged separately. */
  protected chooseDirection(d: WorldsDirection): void {
    this.direction.set(d);
    this.restart();
  }

  protected restart(): void {
    this.s.restart();
    afterNextRender(() => document.getElementById('worlds-step')?.focus(), { injector: this.injector });
  }
}

const FIND_WORDS: Record<string, string> = {
  ask: 'You chose to ask them.',
  check: 'You chose to check something yourself.',
  wait: 'You chose to wait.',
  leave: 'You chose to leave it.',
};
