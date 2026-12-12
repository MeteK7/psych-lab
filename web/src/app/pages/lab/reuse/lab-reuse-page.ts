import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { AppEnvironment } from '../../../shared/app-environment';
import type { InPlacePhase } from '../../../scenes/in-place';
import { PHASES, SITUATIONS, explanations, gaps, picture } from './reuse';

const NONE: Values = {};

/**
 * Visual Lab, engine Stage 2 (2026-12-10): situations from outside psychology drawn by the composer
 * CS3's picture comes from. Development only; nothing is saved or sent.
 */
@Component({
  selector: 'app-lab-reuse-page',
  imports: [InteractiveFigure, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    .tools { display: flex; gap: 1.25rem; flex-wrap: wrap; align-items: end; margin: 0.75rem 0 1rem; }
    .tools label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.9rem; }
    select { font: inherit; }
    fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.75rem 0.6rem; margin: 0.75rem 0 0; }
    legend { font-weight: 600; font-size: 0.95rem; }
    .list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    button { font: inherit; font-size: 0.92rem; text-align: left; padding: 0.35rem 0.6rem; border-radius: 6px;
             border: 1px solid var(--border); background: transparent; color: inherit; cursor: pointer; }
    button[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; padding: calc(0.35rem - 1px) calc(0.6rem - 1px); }
  `,
  template: `
    <h1>Other situations, in CS3’s scene</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Situations from outside psychology, drawn from their meaning by the same code as CS3’s picture. <a routerLink="/lab">Back to the Visual Lab</a></p>
      <div class="tools">
        <label>Situation
          <select (change)="choose($any($event.target).value)" data-reuse="situation">
            @for (s of situations; track s.id) { <option [value]="s.id" [selected]="s.id === id()">{{ s.name }}</option> }
          </select>
        </label>
        <label>Scheme
          <select (change)="scheme.set($any($event.target).value)" data-reuse="scheme">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
      </div>
      <div class="panel" [class]="scheme()">
        <app-vis-interactive [composed]="figure()" [values]="none" controlledBy="native" [scheme]="scheme()" data-reuse="figure" />
      </div>
      <p class="alt"><span class="muted">Text alternative (draft):</span> {{ figure().text['alt'] }}</p>
      @if (problems().length) {
        <ul class="problems" aria-label="Validation problems">@for (p of problems(); track p) { <li>{{ p }}</li> }</ul>
      }
      <fieldset>
        <legend>Phase</legend>
        <div class="list">
          @for (p of phases; track p.id) { <button type="button" [attr.aria-pressed]="phase() === p.id" (click)="phase.set(p.id)" [attr.data-reuse]="'phase-' + p.id">{{ p.name }}</button> }
        </div>
      </fieldset>
      @if (phase() === 'explore') {
        <fieldset>
          <legend>Look at a possibility</legend>
          <div class="list">
            @for (r of readings(); track r) { <button type="button" [attr.aria-pressed]="look() === r" (click)="look.set(look() === r ? null : r)" [attr.data-reuse]="'look-' + r">{{ m().words[r] }}</button> }
          </div>
        </fieldset>
      }
      <h2>Not drawn</h2>
      @if (missing().length) {
        <p class="note">What this situation says that its pictures don’t show:</p>
        <ul data-reuse="gaps">@for (g of missing(); track $index) { <li>“{{ g.where }}”: {{ g.what }}</li> }</ul>
      } @else { <p class="note" data-reuse="no-gaps">Everything this situation says is drawn.</p> }
    }
  `,
})
export class LabReusePage {
  protected readonly env = inject(AppEnvironment);
  protected readonly situations = SITUATIONS;
  protected readonly phases = PHASES;
  protected readonly none = NONE;
  protected readonly id = signal(SITUATIONS[0].id);
  protected readonly phase = signal<InPlacePhase>('event');
  protected readonly look = signal<string | null>(null);
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly m = computed(() => SITUATIONS.find((s) => s.id === this.id())!.meaning);
  protected readonly readings = computed(() => explanations(this.m()));
  protected readonly figure = computed(() => picture(this.m(), this.phase(), this.look()));
  protected readonly missing = computed(() => gaps(this.m()));
  protected readonly problems = computed(() => [...validateScene(this.figure().scene, lookupOf(this.figure())), ...spacingWarnings(this.figure().scene, lookupOf(this.figure()))]);

  protected choose(id: string): void {
    this.id.set(id);
    this.phase.set('event');
    this.look.set(null);
  }
}
