import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { composeStage } from './stage';
import { Scenario, scenarios } from './scenarios';

const NONE: Values = {};

/**
 * Visual Lab, experimental (2026-11-30, Milestone A): what happened, and what might explain it, as
 * recognizable scenes. The stage (`stage.ts`) composes every scenario the same way; the scenes are
 * prepared per scenario (`scenarios.ts`) from reusable objects (`objects.ts`). The controls sit beside
 * the stage, as CS3's step 3 would have them: tick the possibilities that could also explain what
 * happened, and look at each one in turn. Not in any exercise. Development only.
 */
@Component({
  selector: 'app-lab-stage-page',
  imports: [InteractiveFigure, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    /* Wider than the page's reading column, so the stage is drawn near its design size beside the controls. */
    .layout { display: grid; grid-template-columns: 16rem minmax(0, 1fr); gap: 1.5rem; align-items: start; margin-top: 1rem;
              width: min(1280px, calc(100vw - 3rem)); position: relative; left: 50%; transform: translateX(-50%); }
    @media (max-width: 60rem) { .layout { grid-template-columns: 1fr; } }
    fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.75rem; margin: 0 0 0.75rem; }
    legend { font-weight: 600; font-size: 0.95rem; }
    .row { display: flex; gap: 0.5rem; align-items: flex-start; margin: 0.3rem 0; font-size: 0.95rem; }
    .row input { margin-top: 0.25rem; }
    select { font: inherit; max-width: 100%; }
    .stage { position: sticky; top: 1rem; }
  `,
  template: `
    <h1>What happened, and what might explain it</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Milestone A: recognizable scenes for one situation and its possible explanations, composed by one stage that a second, unrelated situation uses too.</p>
      <ul class="notes muted">
        <li>Left of the stage: what happened, drawn solid. It never changes with what you tick.</li>
        <li>Right: one possibility at a time, inside a dashed frame marked as possible. Tick another and it rises in; choose which to look at below.</li>
        <li>Not in any exercise yet. <a routerLink="/lab">Back to the Visual Lab</a></li>
      </ul>

      <div class="layout">
        <div>
          <label class="tier">Situation
            <select (change)="choose($any($event.target).value)" data-stage="scenario">
              @for (s of all; track s.id) { <option [value]="s.id" [selected]="s.id === scenario().id">{{ s.name }}</option> }
            </select>
          </label>
          <label class="tier">Scheme
            <select (change)="scheme.set($any($event.target).value)">
              <option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
          <fieldset>
            <legend>Could these also explain it? Tick any that could.</legend>
            <p class="note muted">First reading: {{ words()[scenario().first] }}</p>
            @for (p of others(); track p.id) {
              <label class="row"><input type="checkbox" [checked]="ticked().includes(p.id)" (change)="toggle(p.id)" [attr.data-stage]="'tick-' + p.id" /> {{ words()[p.caption] }}</label>
            }
          </fieldset>
          <fieldset>
            <legend>Look at</legend>
            @for (id of shown(); track id) {
              <label class="row"><input type="radio" name="look" [checked]="focus() === id" (change)="focus.set(id)" [attr.data-stage]="'look-' + id" /> {{ words()[id] }}</label>
            }
          </fieldset>
        </div>
        <div class="stage">
          @for (key of [scenario().id]; track key) {
            <div class="panel" [class]="scheme()">
              <app-vis-interactive [composed]="composed()" [values]="none" controlledBy="native" [scheme]="scheme()" data-stage="figure" />
            </div>
          }
          <p class="alt"><span class="muted">Text alternative:</span> {{ composed().text['alt'] }}</p>
          @if (problems().length) {
            <ul class="problems" aria-label="Validation problems">@for (p of problems(); track p) { <li>{{ p }}</li> }</ul>
          }
        </div>
      </div>
    }
  `,
})
export class LabStagePage {
  protected readonly env = inject(AppEnvironment);
  protected readonly all: Scenario[] = scenarios();
  protected readonly none = NONE;
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly scenario = signal<Scenario>(this.all[0]);
  protected readonly words = computed(() => this.scenario().words);
  protected readonly ticked = signal<string[]>([]);
  protected readonly focus = signal<string>(this.all[0].first);

  protected readonly others = computed(() => this.scenario().spec.possibilities.filter((p) => p.id !== this.scenario().first));
  /** The first reading, then each ticked one, in the list's order. */
  protected readonly shown = computed(() => [this.scenario().first, ...this.others().map((p) => p.id).filter((id) => this.ticked().includes(id))]);

  protected readonly composed = computed(() => {
    const s = this.scenario();
    const focus = this.focus();
    const alt = `${s.words['observed']} ${s.words[focus] ? `Possibly: ${s.words[focus]}` : ''} (${s.words['note']})`;
    return composeStage(s.spec, { shown: this.shown(), focus }, s.words, alt);
  });
  protected readonly problems = computed(() => {
    const c = this.composed();
    return [...validateScene(c.scene, lookupOf(c)), ...spacingWarnings(c.scene, lookupOf(c))];
  });

  constructor() {
    // Unticking the one looked at goes back to the first reading.
    effect(() => {
      if (!this.shown().includes(this.focus())) this.focus.set(this.scenario().first);
    });
  }

  protected choose(id: string): void {
    const s = this.all.find((x) => x.id === id)!;
    this.scenario.set(s);
    this.ticked.set([]);
    this.focus.set(s.first);
  }

  /** Ticking a possibility looks at it at once; unticking leaves what is looked at, unless it was this one. */
  protected toggle(id: string): void {
    const on = !this.ticked().includes(id);
    this.ticked.update((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));
    if (on) this.focus.set(id);
  }
}
