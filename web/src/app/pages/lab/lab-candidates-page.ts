import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CS_NOT_ENOUGH_V5 } from '../../../content/cs-not-enough-v5';
import { AppEnvironment } from '../../shared/app-environment';
import { Composed, InteractiveFigure, Layer, SurfaceScheme, composeScene, kit, lookupOf, spacingWarnings, validateScene } from '../../shared/visual';

type Candidate = kit.Candidate;

/** A source the prototypes draw: an observation, its candidates and their words, in an area's theme. */
export interface Source {
  id: string;
  name: string;
  theme: string;
  observation: string;
  candidates: Candidate[];
  words: Record<string, string>;
  /** What the step calls the observation and the candidates, for the controls. */
  terms: { held: string; mark: string };
}

/** CS3's own scenarios and readings, as the exercise's content gives them (v4), unchanged. */
function cs3Sources(): Source[] {
  const c = CS_NOT_ENOUGH_V5;
  return c.situation.scenarios.map((s) => ({
    id: `cs3-${s.id}`,
    name: `CS3 · ${s.text}`,
    theme: 'cognitive',
    observation: 'observation',
    candidates: [...s.readings.map((r) => ({ id: r.id, key: r.id })), { id: 'unnamed', key: 'unnamed', open: true }],
    words: { observation: s.text, ...Object.fromEntries(s.readings.map((r) => [r.id, r.text])), unnamed: c.fit.something_else },
    terms: { held: c.first.ask, mark: c.fit.ask },
  }));
}

/** A small example outside psychology, drawn by the same three functions: no renderer of its own. */
const PROJECT: Source = {
  id: 'project-release',
  name: 'Project planning · The release slipped by a week.',
  theme: 'action',
  observation: 'observation',
  candidates: [
    { id: 'scope', key: 'scope' },
    { id: 'absence', key: 'absence' },
    { id: 'dependency', key: 'dependency' },
    { id: 'testing', key: 'testing' },
    { id: 'unnamed', key: 'unnamed', open: true },
  ],
  words: {
    observation: 'The release slipped by a week.',
    scope: 'The scope grew during the sprint.',
    absence: 'Someone on the team was off sick.',
    dependency: 'A dependency arrived late.',
    testing: 'Testing took longer than planned.',
    unnamed: 'Something not yet named',
  },
  terms: { held: 'The team’s first explanation', mark: 'Which others would also explain the slip? Tick any that could.' },
};

/** Every source the page draws: CS3's six scenarios, then the project example. */
export function candidateSources(): Source[] {
  return [...cs3Sources(), PROJECT];
}

export const DIRECTIONS = [
  {
    id: 'fit',
    name: 'A · Same gap, several fits',
    mechanism: 'Underdetermined fit: one constraint, several candidates that satisfy it equally (kit.fitLayers).',
    draw: (s: kit.CandidateSet) => kit.fitLayers(s),
    size: kit.FIT_FRAME,
  },
  {
    id: 'overlap',
    name: 'B · Shared ground',
    mechanism: 'Evidence in the overlap: what lies inside every candidate’s region can’t tell them apart (kit.overlapLayers).',
    draw: (s: kit.CandidateSet, seed: string) => kit.overlapLayers(s, seed),
    size: kit.CANDIDATE_FRAME,
  },
  {
    id: 'frames',
    name: 'C · One observation, many frames',
    mechanism: 'Invariant core, alternative frames: the content held fixed while the frame around it changes (kit.framesLayers).',
    draw: (s: kit.CandidateSet, seed: string) => kit.framesLayers(s, seed),
    size: kit.CANDIDATE_FRAME,
  },
] as const;

/**
 * The Visual Lab: prototypes for "Not enough to go on" (CS3), 2026-11-30, under review. Three ways
 * of showing that what happened fits more than one reading, each drawn by one domain-neutral
 * function in the engine's kit (`representation/kit/candidates.ts`) from CS3's own content, and from a
 * project-planning example by the same functions. The exercise itself is unchanged: this page binds
 * the figures as the exercise's step 3 would, with its tick boxes as the control. Development only.
 */
@Component({
  selector: 'app-lab-candidates-page',
  imports: [InteractiveFigure, RouterLink],
  styleUrls: ['./lab.css'],
  styles: `
    .controls { display: flex; flex-wrap: wrap; gap: 0.75rem 2rem; align-items: start; margin: 0.75rem 0 1rem; }
    fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem 0.75rem; margin: 0; max-width: 34rem; }
    legend { font-weight: 600; font-size: 0.95rem; }
    .row { display: flex; gap: 0.5rem; align-items: flex-start; margin: 0.25rem 0; font-size: 0.95rem; }
    .row input { margin-top: 0.25rem; }
    select { max-width: 40rem; font: inherit; }
    .direction { margin: 1.5rem 0 2rem; }
    .direction .figure { max-width: 760px; }
    .mechanism { font-size: 0.9rem; margin: 0.25rem 0 0.5rem; }
  `,
  template: `
    <h1>Not enough to go on: visual prototypes</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Three working directions for CS3's step 3: what happened stays the same, and it fits more than one reading.</p>
      <ul class="notes muted">
        <li>Each figure is drawn by one domain-neutral function in the engine's kit, from the exercise's own words. The exercise is unchanged.</li>
        <li>Tick and untick below, by mouse or keyboard: the figures follow. No candidate is ever drawn larger, nearer or set apart.</li>
        <li>The last source is a project-planning example, drawn by the same three functions.</li>
        <li><a routerLink="/lab">Back to the Visual Lab</a></li>
      </ul>

      <div class="controls">
        <label class="tier">Source
          <select [value]="sourceId()" (change)="choose($any($event.target).value)" data-candidates="source">
            @for (s of sources; track s.id) { <option [value]="s.id" [selected]="s.id === sourceId()">{{ s.name }}</option> }
          </select>
        </label>
        <label class="tier">Scheme
          <select [value]="scheme()" (change)="scheme.set($any($event.target).value)">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <div class="controls">
        <fieldset>
          <legend>{{ source().terms.held }}</legend>
          @for (c of named(); track c.id) {
            <label class="row"><input type="radio" name="held" [checked]="held() === c.id" (change)="hold(c.id)" /> {{ source().words[c.key] }}</label>
          }
        </fieldset>
        <fieldset>
          <legend>{{ source().terms.mark }}</legend>
          @for (c of others(); track c.id) {
            <label class="row"><input type="checkbox" [checked]="consistent().includes(c.id)" (change)="toggle(c.id)" [attr.data-candidates]="'mark-' + c.id" /> {{ source().words[c.key] }}</label>
          }
        </fieldset>
      </div>

      @for (key of [sourceId() + '|' + held()]; track key) {
        @for (d of directions; track d.id) {
          <section class="direction" [attr.aria-labelledby]="'dir-' + d.id">
            <h2 [id]="'dir-' + d.id">{{ d.name }}</h2>
            <p class="mechanism"><span class="muted">Reusable mechanism:</span> {{ d.mechanism }}</p>
            <div class="panel figure" [class]="scheme()">
              <app-vis-interactive [composed]="figures()[d.id]" [values]="{}" controlledBy="native" [scheme]="scheme()" [attr.data-candidates]="'figure-' + d.id" />
            </div>
            <p class="alt"><span class="muted">Text alternative:</span> {{ figures()[d.id].text['alt'] }}</p>
            @if (problems()[d.id].length) {
              <ul class="problems" aria-label="Validation problems">@for (p of problems()[d.id]; track p) { <li>{{ p }}</li> }</ul>
            }
          </section>
        }
      }
    }
  `,
})
export class LabCandidatesPage {
  protected readonly env = inject(AppEnvironment);
  protected readonly sources: Source[] = candidateSources();
  protected readonly directions = DIRECTIONS;

  protected readonly sourceId = signal(this.sources[1].id);
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly source = computed(() => this.sources.find((s) => s.id === this.sourceId())!);
  protected readonly named = computed(() => this.source().candidates.filter((c) => !c.open));
  protected readonly held = signal(this.sources[1].candidates[1].id);
  protected readonly consistent = signal<string[]>([]);
  protected readonly others = computed(() => this.source().candidates.filter((c) => c.id !== this.held()));

  protected readonly set = computed<kit.CandidateSet>(() => ({
    observation: this.source().observation,
    candidates: this.source().candidates,
    consistent: this.consistent(),
    held: this.held(),
  }));

  protected readonly figures = computed(() => {
    const s = this.source();
    const set = this.set();
    const n = set.candidates.filter((c) => kit.isMarked(set, c.id)).length;
    const alt = `${s.words['observation']} ${n === 1 ? 'One candidate fits it so far.' : `${n} candidates fit it equally; on its own, it doesn't show which is right.`}`;
    return Object.fromEntries(
      DIRECTIONS.map((d) => [d.id, this.compose(`prototype.candidates-${d.id}`, s, d.draw(set, `${s.id}`) as Layer[], alt, d.size)]),
    ) as Record<string, Composed>;
  });

  protected readonly problems = computed(() =>
    Object.fromEntries(Object.entries(this.figures()).map(([id, c]) => [id, [...validateScene(c.scene, lookupOf(c)), ...spacingWarnings(c.scene, lookupOf(c))]])),
  );

  private compose(id: string, s: Source, layers: Layer[], alt: string, size: { width: number; height: number }): Composed {
    return composeScene({ id, version: 1, theme: s.theme, size, layers, alt, seed: id }, s.words);
  }

  protected choose(id: string): void {
    this.sourceId.set(id);
    this.held.set(this.named()[0].id);
    this.consistent.set([]);
  }

  protected hold(id: string): void {
    this.held.set(id);
    this.consistent.update((ids) => ids.filter((x) => x !== id));
  }

  protected toggle(id: string): void {
    this.consistent.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
}
