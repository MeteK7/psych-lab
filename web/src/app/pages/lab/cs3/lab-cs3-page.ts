import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { fill } from '../../../../content';
import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import { CardPick } from '../../../experiences/cognitive-shifts/card-pick';
import { fitNote } from '../../../experiences/cognitive-shifts/cs-logic';
import { RatingScale } from '../../../shared/rating-scale';
import { AppEnvironment } from '../../../shared/app-environment';
import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { ART_SETS, usePrepared } from '../stage/prepared';
import { CS3_SCENES } from '../../../scenes/cs3/meanings';
import { Direction, LabPick, LabState, LabStep, OWN_ADDED, explorable, figureFor, firstId, ownReadings, withOwnReadings } from './cs3-flow';

const NONE: Values = {};

/**
 * Visual Lab, CS3 Stage 1a (2026-12-03): CS3's Steps 2–5 for "Your manager moves your weekly meeting
 * without saying why", with CS3's own wording and controls, beside one scene that stays in place
 * through the steps. What happened is fixed in the middle; the explanations are drawn around it, one
 * at a time, when the viewer chooses to look. The tick boxes and the "look at" buttons are separate:
 * looking never ticks, and ticking never shows. Nothing is saved or sent. Development only.
 */
@Component({
  selector: 'app-lab-cs3-page',
  imports: [CardPick, RatingScale, InteractiveFigure, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    /* The scene is laid out at 960 units with 13-unit words: it needs about 960 px to be read at that size.
       Side by side only where the window gives it that room; below, the picture goes under the steps at full
       width (same order for keyboard and eye), not squeezed beside them. */
    .layout { display: grid; grid-template-columns: 24rem minmax(0, 1fr); gap: 1.75rem; align-items: start; margin-top: 1rem;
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
    .quote { font-size: 1.05rem; }
    .choice { border: 0; padding: 0; margin: 0 0 1rem; }
    .choice legend { font-weight: 600; margin-bottom: 0.5rem; }
    .option { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.55rem 0.7rem; margin-bottom: 0.45rem;
              border: 1px solid var(--border); border-radius: 8px; cursor: pointer; }
    .option.chosen { border-color: var(--accent); border-width: 2px; padding: calc(0.55rem - 1px) calc(0.7rem - 1px); }
    .option input { margin-top: 0.25rem; }
    .check { display: flex; gap: 0.5rem; align-items: flex-start; margin-bottom: 0.4rem; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem; }
    .field input { padding: 0.4rem; font: inherit; }
    .sub { font-size: 0.875rem; color: var(--muted); }
    .own { display: flex; gap: 0.75rem; align-items: flex-end; flex-wrap: wrap; margin-bottom: 0.75rem; }
    .own .field { margin-bottom: 0; flex: 1; }
    .facts { margin: 0 0 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--border); border-radius: 8px;
             background: color-mix(in srgb, var(--text) 4%, transparent); }
    .facts h3 { margin: 0 0 0.25rem; font-size: 0.95rem; }
    .facts p { margin: 0; }
    .mine { margin-top: 0.5rem !important; color: var(--muted); }
    .hint { margin: 0 0 0.6rem; color: var(--muted); font-size: 0.95rem; }
    .decide { color: var(--muted); }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .note p { margin: 0 0 0.4rem; }
    .keep h3 { font-size: 1rem; margin: 1rem 0 0.25rem; }
    .keep ol { margin: 0; padding-left: 1.25rem; }
    .buttons { display: flex; gap: 0.75rem; margin-top: 0.75rem; }
    /* Looking at an explanation: its own group of buttons, by the picture, apart from the tick boxes. */
    .look { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.75rem 0.6rem; margin: 0.75rem 0 0; }
    .look legend { font-weight: 600; font-size: 0.95rem; }
    .look .hint { margin: 0.1rem 0 0.5rem; font-size: 0.9rem; }
    .look-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .look button { font: inherit; font-size: 0.92rem; text-align: left; padding: 0.35rem 0.6rem; border-radius: 6px;
                   border: 1px solid var(--border); background: transparent; color: inherit; cursor: pointer; }
    .look button[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; padding: calc(0.35rem - 1px) calc(0.6rem - 1px); }
    .first-tag { color: var(--muted); font-size: 0.85rem; }
    .waiting { min-height: 12rem; display: grid; place-items: center; border: 1px dashed var(--border); border-radius: 8px; padding: 1rem; }
  `,
  template: `
    <h1>CS3 · Not enough to go on, in one scene</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Stages 1a–1c. CS3’s Steps 2–5, with one scene that stays in place, for each of CS3’s six situations.</p>
      <ul class="notes muted">
        <li>CS3’s own wording and controls. Nothing here is saved or sent; leaving the page forgets it. Step 1 (choosing a situation) has no picture and isn’t repeated here.</li>
        <li>What happened stays fixed in the middle. An explanation is drawn around it only when you choose to look at it, below the picture; the tick boxes stay as CS3 has them, and looking never ticks.</li>
        <li>In CS3 itself since 2026-12-07 (development code; R3 pending), drawn by the same code. This page adds what CS3 doesn’t have: the side-by-side baseline and the Lab’s prepared art. <a routerLink="/lab">Back to the Visual Lab</a></li>
      </ul>
      <div class="tools">
        <label>Situation
          <select (change)="chooseScene($any($event.target).value)" data-cs3="scene">
            @for (s of scenes; track s.id) { <option [value]="s.id" [selected]="s.id === sceneId()">{{ s.meaning.words['observed'] }}</option> }
          </select>
        </label>
        <label>Direction
          <select (change)="direction.set($any($event.target).value)" data-cs3="direction">
            <option value="in-place">In place</option>
            <option value="side-by-side">Side by side (baseline)</option>
          </select>
        </label>
        <label>Scheme
          <select (change)="scheme.set($any($event.target).value)" data-cs3="scheme">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <label>People and things
          <select (change)="art.set($any($event.target).value)" data-cs3="art">
            <option value="drawn">Drawn</option>
            @for (s of sets; track s.id) { <option [value]="s.id">{{ s.name }}</option> }
          </select>
        </label>
        <button type="button" (click)="restart()" data-cs3="restart">Start again</button>
      </div>

      <div class="layout">
        <section aria-labelledby="cs3-step">
          <div class="step-head">
            <h2 id="cs3-step" tabindex="-1">Step {{ step() }} of 5</h2>
            @if (step() > 2) { <button type="button" (click)="go(back())" data-cs3="back">Back</button> }
          </div>
          @for (key of [sceneId()]; track key) {
          @switch (step()) {
            @case (2) {
              <p class="quote">{{ m().words['observed'] }}</p>
              <app-card-pick [legend]="c.first.ask" [cards]="cards()" [ownChoice]="c.first.own_choice" [ownLabel]="c.first.own_label" [(value)]="first" />
              <app-rating-scale [item]="c.first.certainty" [(value)]="before" />
              <button class="primary" type="button" [disabled]="!first() || before() === null" (click)="go(3)" data-cs3="next">{{ c.next_label }}</button>
            }
            @case (3) {
              <section class="facts" aria-labelledby="cs3-facts">
                <h3 id="cs3-facts">{{ c.fit.facts_label }}</h3>
                <p>{{ m().words['observed'] }}</p>
                <p class="mine">{{ say(c.fit.your_reading, { reading: first()?.text ?? '' }) }}</p>
              </section>
              <fieldset class="choice">
                <legend>{{ c.fit.ask }}</legend>
                <p class="hint">{{ c.fit.hint }}</p>
                @for (r of others(); track r.id) {
                  <label class="check"><input type="checkbox" [checked]="ticks().includes(r.id)" (change)="toggle(r.id)" [attr.data-cs3]="'tick-' + r.id" /> {{ r.text }}</label>
                }
                @if (own(); as o) {
                  <label class="check"><input type="checkbox" checked disabled /> {{ o.text }}</label>
                }
                <label class="check"><input type="checkbox" [checked]="somethingElse()" (change)="somethingElse.set(!somethingElse())" data-cs3="tick-unnamed" /> {{ c.fit.something_else }}</label>
              </fieldset>
              @if (!own()) {
                <form class="own" (submit)="$event.preventDefault(); addOwn()">
                  <label class="field">
                    <span>{{ c.fit.own_prompt }}</span>
                    <span class="sub">{{ c.fit.own_label }}</span>
                    <input type="text" maxlength="120" [value]="ownText()" (input)="ownText.set($any($event.target).value)" data-cs3="own-text" />
                  </label>
                  <button type="submit" [disabled]="!ownText().trim()" data-cs3="own-add">{{ c.fit.add }}</button>
                </form>
              }
              @if (noteShown()) {
                <div class="note" role="status">
                  <p>{{ say(c.fit[fitNote().key], { n: fitNote().n }) }}</p>
                  @if (somethingElse()) { <p>{{ c.fit.note_something }}</p> }
                  <p>{{ c.fit.note_always }}</p>
                </div>
                <button class="primary" type="button" (click)="go(4)" data-cs3="next" id="cs3-fit-next">{{ c.next_label }}</button>
              } @else {
                <button class="primary" type="button" (click)="showNote()" data-cs3="done">{{ c.fit.done }}</button>
              }
            }
            @case (4) {
              <p>{{ c.find.intro }}</p>
              <p class="decide">{{ c.find.decide }}</p>
              <fieldset class="choice">
                <legend>{{ c.find.ask }}</legend>
                @for (o of c.find.options; track o.id) {
                  <label class="option" [class.chosen]="find() === o.id">
                    <input type="radio" name="cs3-lab-find" [checked]="find() === o.id" (change)="find.set(o.id)" [attr.data-cs3]="'find-' + o.id" />
                    <span>{{ o.label }}</span>
                  </label>
                }
              </fieldset>
              @if (follow(); as text) { <p class="note" role="status">{{ text }}</p> }
              <button class="primary" type="button" [disabled]="!find()" (click)="go(5)" data-cs3="next">{{ c.next_label }}</button>
            }
            @case (5) {
              <p class="quote">{{ say(c.after.reading, { reading: first()?.text ?? '' }) }}</p>
              <p>{{ c.after.checked }}</p>
              <app-rating-scale [item]="c.after.certainty" [(value)]="after" />
              <p>{{ c.after.no_direction }}</p>
              @if (after() !== null) {
                <div class="note" role="status">
                  <p>{{ say(c.after.compared, { before: before() ?? 0, now: after() ?? 0 }) }}</p>
                  <p>{{ c.after.compared_means }}</p>
                </div>
              }
              <section class="keep" aria-labelledby="cs3-keep">
                <h3 id="cs3-keep">{{ c.after.keep_heading }}</h3>
                <ol>@for (q of c.after.keep; track q) { <li>{{ q }}</li> }</ol>
              </section>
              <p class="note muted">In the Lab, finishing does nothing: nothing is saved.</p>
            }
          }
          }
        </section>

        <div class="stage">
          @if (figure(); as f) {
            @for (key of [direction()]; track key) {
              <div class="panel" [class]="scheme()">
                <app-vis-interactive [composed]="f" [values]="none" controlledBy="native" [scheme]="scheme()" data-cs3="figure" />
              </div>
            }
            <p class="alt"><span class="muted">Text alternative (draft wording, for review):</span> <span data-cs3="alt">{{ f.text['alt'] }}</span></p>
            @if (problems().length) {
              <ul class="problems" aria-label="Validation problems">@for (p of problems(); track p) { <li>{{ p }}</li> }</ul>
            }
          } @else {
            <p class="waiting muted" data-cs3="no-figure">The closing picture comes after the rating.</p>
          }
          @if (step() === 3) {
            <fieldset class="look" data-cs3="look">
              <legend>Look at a possibility</legend>
              <p class="hint muted">Shows it around what happened. It doesn’t tick or untick anything.</p>
              <div class="look-list">
                @for (id of shown(); track id) {
                  <button type="button" [attr.aria-pressed]="looked() === id" (click)="look(id)" [attr.data-cs3]="'look-' + id">
                    {{ lookName(id) }}@if (id === firstReading()) { <span class="first-tag"> · your first reading</span> }
                  </button>
                }
              </div>
            </fieldset>
          }
        </div>
      </div>
    }
  `,
})
export class LabCs3Page {
  protected readonly env = inject(AppEnvironment);
  private readonly injector = inject(Injector);
  protected readonly c = CS_NOT_ENOUGH_V5;
  protected readonly scenes = CS3_SCENES;
  protected readonly sceneId = signal(CS3_SCENES[0].id);
  protected readonly scene = computed(() => this.scenes.find((s) => s.id === this.sceneId())!);
  protected readonly m = computed(() => this.scene().meaning);
  protected readonly none = NONE;
  protected readonly sets = ART_SETS;
  protected readonly cards = computed(() => CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === this.sceneId())!.readings);

  protected readonly direction = signal<Direction>('in-place');
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly art = signal('drawn');

  // The page's answers: held here only, never saved or sent.
  protected readonly step = signal<LabStep>(2);
  protected readonly first = signal<LabPick | null>(null);
  protected readonly before = signal<number | null>(null);
  protected readonly ticks = signal<string[]>([]);
  protected readonly somethingElse = signal(false);
  protected readonly own = signal<LabPick | null>(null);
  protected readonly ownText = signal('');
  protected readonly noteShown = signal(false);
  protected readonly looked = signal<string | null>(null);
  protected readonly find = signal<string | null>(null);
  protected readonly after = signal<number | null>(null);

  protected readonly state = computed<LabState>(() => ({ step: this.step(), first: this.first(), looked: this.looked(), own: this.own(), find: this.find(), after: this.after() }));
  protected readonly meaning = computed(() => withOwnReadings(this.m(), ownReadings(this.state())));
  protected readonly shown = computed(() => explorable(this.meaning()));
  /** A look button's name: the reading's text, or the viewer's own words for their own (the picture never has them). */
  protected lookName(id: string): string {
    return ownReadings(this.state()).find((o) => o.id === id)?.text ?? this.meaning().words[id];
  }
  protected readonly firstReading = computed(() => firstId(this.state()));
  /** CS3's tick boxes: every reading but the first. */
  protected readonly others = computed(() => this.cards().filter((r) => r.id !== this.first()?.id));
  protected readonly fitNote = computed(() => fitNote(this.ticks().length + (this.own() ? 1 : 0)));
  protected readonly follow = computed(() => this.c.find.options.find((o) => o.id === this.find())?.follow);

  protected readonly figure = computed(() => {
    usePrepared(this.sets.find((s) => s.id === this.art()));
    return figureFor(this.meaning(), this.state(), this.direction(), this.scene().steps);
  });
  protected readonly problems = computed(() => {
    const f = this.figure();
    return f ? [...validateScene(f.scene, lookupOf(f)), ...spacingWarnings(f.scene, lookupOf(f))] : [];
  });

  protected say(text: string, values: Record<string, string | number>): string {
    return fill(text, values);
  }

  protected back(): LabStep {
    return Math.max(2, this.step() - 1) as LabStep;
  }

  protected go(step: LabStep): void {
    this.step.set(step);
    // Step 5's rating starts empty each time, as CS3's does, so the closing frame always waits for it.
    if (step === 5) this.after.set(null);
    // After the new step is drawn, so no key pressed in between lands on the old step's controls.
    afterNextRender(() => document.getElementById('cs3-step')?.focus(), { injector: this.injector });
  }

  /** Done is replaced by the note and Next: focus goes to Next, so the keyboard keeps its place (CS3 itself loses it). */
  protected showNote(): void {
    this.noteShown.set(true);
    afterNextRender(() => document.getElementById('cs3-fit-next')?.focus(), { injector: this.injector });
  }

  /** Looking at an explanation; pressing it again stops looking. Never changes a tick. */
  protected look(id: string): void {
    this.looked.set(this.looked() === id ? null : id);
  }

  protected toggle(id: string): void {
    this.ticks.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected addOwn(): void {
    const text = this.ownText().trim();
    if (!text) return;
    this.own.set({ id: OWN_ADDED, text });
    this.ownText.set('');
  }

  /** Another situation: everything answered so far is forgotten, as on starting again. */
  protected chooseScene(id: string): void {
    this.sceneId.set(id);
    this.restart();
  }

  protected restart(): void {
    this.step.set(2);
    this.first.set(null);
    this.before.set(null);
    this.ticks.set([]);
    this.somethingElse.set(false);
    this.own.set(null);
    this.ownText.set('');
    this.noteShown.set(false);
    this.looked.set(null);
    this.find.set(null);
    this.after.set(null);
  }
}
