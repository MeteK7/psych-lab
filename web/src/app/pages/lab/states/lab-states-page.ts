import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { AppEnvironment } from '../../../shared/app-environment';
import type { InPlacePhase } from '../../../scenes/in-place';
import { PHASES } from '../reuse/reuse';
import { ASSETS } from './catalogue';
import { Mode, momentsOf, scene } from './compose';
import { BUILT_WITH } from './situations';
import { UNSEEN } from './unseen';

const NONE: Values = {};

/**
 * Visual Lab, hybrid assets (2026-12-11): situations whose things are drawn as they are said to be, and what
 * happened at more than one time. Development only; nothing is saved or sent.
 */
@Component({
  selector: 'app-lab-states-page',
  imports: [InteractiveFigure, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    .tools { display: flex; gap: 1.25rem; flex-wrap: wrap; align-items: end; margin: 0.75rem 0 1rem; }
    .tools label, .time { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.9rem; }
    .time { margin: 0.75rem auto 0; max-width: 26rem; }
    select { font: inherit; }
    fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.75rem 0.6rem; margin: 0.75rem 0 0; }
    legend { font-weight: 600; font-size: 0.95rem; }
    .list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    button { font: inherit; font-size: 0.92rem; text-align: left; padding: 0.35rem 0.6rem; border-radius: 6px;
             border: 1px solid var(--border); background: transparent; color: inherit; cursor: pointer; }
    button[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; padding: calc(0.35rem - 1px) calc(0.6rem - 1px); }
  `,
  template: `
    <h1>Things as they are, and as time passes</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">A proof of concept: things drawn in the state they’re said to be in, and events drawn at more than one time. <a routerLink="/lab/states-test">The words-hidden test</a> · <a routerLink="/lab">Back to the Visual Lab</a></p>
      <div class="tools">
        <label>Situation
          <select (change)="choose($any($event.target).value)" data-states="situation">
            @for (s of situations; track s.id) { <option [value]="s.id" [selected]="s.id === id()">{{ s.name }}</option> }
          </select>
        </label>
        <label>Drawn with
          <select (change)="mode.set($any($event.target).value)" data-states="mode">
            <option value="described">States, icons and described things</option>
            <option value="icons">States and icons only</option>
            <option value="today">Today’s engine</option>
          </select>
        </label>
        @if (moments() > 1 && mode() !== 'today') {
          <label>Time
            <select (change)="through.set($any($event.target).value === 'through')" data-states="time">
              <option value="beside">Side by side</option><option value="through" [selected]="through()">Move through it</option>
            </select>
          </label>
        }
        <label>Scheme
          <select (change)="scheme.set($any($event.target).value)" data-states="scheme">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <label>Words
          <select (change)="wordless.set($any($event.target).value === 'hidden')" data-states="words">
            <option value="shown">Shown</option><option value="hidden">Hidden</option>
          </select>
        </label>
      </div>
      <div class="panel" [class]="scheme()">
        <app-vis-interactive [composed]="figure()" [values]="none" controlledBy="native" [scheme]="scheme()" data-states="figure" />
      </div>
      @if (through() && moments() > 1 && mode() !== 'today') {
        <label class="time">Move through time
          <input type="range" min="0" [max]="moments() - 1" step="0.5" [value]="at()" (input)="at.set(+$any($event.target).value)" [attr.aria-valuetext]="when()" data-states="when">
          <span class="muted">{{ when() }}</span>
        </label>
      }
      @if (problems().length) {
        <ul class="problems" aria-label="Validation problems">@for (p of problems(); track p) { <li>{{ p }}</li> }</ul>
      }
      <fieldset>
        <legend>Phase</legend>
        <div class="list">
          @for (p of phases; track p.id) { <button type="button" [attr.aria-pressed]="phase() === p.id" (click)="phase.set(p.id)" [attr.data-states]="'phase-' + p.id">{{ p.name }}</button> }
        </div>
      </fieldset>
      @if (phase() === 'explore') {
        <fieldset>
          <legend>Look at a possibility</legend>
          <div class="list">
            @for (r of readings(); track r) { <button type="button" [attr.aria-pressed]="look() === r" (click)="look.set(look() === r ? null : r)" [attr.data-states]="'look-' + r">{{ s().meaning.words[r] }}</button> }
          </div>
        </fieldset>
      }
    }
  `,
})
export class LabStatesPage {
  protected readonly env = inject(AppEnvironment);
  protected readonly situations = [...BUILT_WITH, ...UNSEEN];
  protected readonly phases = PHASES;
  protected readonly none = NONE;
  protected readonly id = signal(BUILT_WITH[0].id);
  protected readonly phase = signal<InPlacePhase>('event');
  protected readonly look = signal<string | null>(null);
  protected readonly mode = signal<Mode>('described');
  protected readonly through = signal(false);
  protected readonly at = signal(0);
  protected readonly wordless = signal(false);
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly s = computed(() => this.situations.find((s) => s.id === this.id())!);
  protected readonly readings = computed(() => Object.keys(this.s().meaning.readings));
  protected readonly moments = computed(() => momentsOf(this.s(), ASSETS));
  protected readonly when = computed(() => {
    const { rep, words } = this.s().meaning;
    return Number.isInteger(this.at()) ? words[`at.${rep.time.phases[this.at()]}`] : 'in between: not known';
  });
  protected readonly figure = computed(() =>
    scene(this.s(), { phase: this.phase(), look: this.look(), mode: this.mode(), wordless: this.wordless(), ...(this.through() ? { moment: this.at() } : {}) }, ASSETS),
  );
  protected readonly problems = computed(() => [...validateScene(this.figure().scene, lookupOf(this.figure())), ...spacingWarnings(this.figure().scene, lookupOf(this.figure()))]);

  protected choose(id: string): void {
    this.id.set(id);
    this.phase.set('event');
    this.look.set(null);
    this.at.set(0);
  }
}
