import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { InteractiveFigure, SurfaceScheme, Values, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { PreparedKey } from '../../../scenes/objects';
import { ART_SETS, Candidate, Picks, usePrepared } from './prepared';
import { composeStage } from './stage';
import { Scenario, generatedScenarios, scenarios } from './scenarios';
import { KNOWN_LOOKS, depictObserved, depictReading, drawable, undrawn } from './semantic/depict';
import { enteredScenario, evalScenarios, exampleReplies, freeTextScenarios, liveScenarios } from './semantic/free-text';
import type { Statement } from '../../../shared/visual';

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
    /* The review of a set's prepared art: each candidate's original beside its trace, anchors marked. */
    .review { margin-top: 2rem; }
    .review h2 { font-size: 1.15rem; }
    .subject { border-top: 1px solid var(--border); padding: 0.75rem 0; }
    .subject h3 { font-size: 1rem; margin: 0 0 0.5rem; }
    .candidates { display: flex; flex-wrap: wrap; gap: 1rem; }
    .candidate { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem; }
    .candidate.picked { outline: 2px solid var(--focus, currentColor); }
    .pair { display: flex; gap: 0.5rem; }
    .pair img, .pair svg { width: 220px; height: 220px; background: #fff; border: 1px solid var(--border); }
    .facts { font-size: 0.85rem; margin: 0.4rem 0 0; }
    /* The meaning generated scenes are drawn from: each statement, how firmly it is held, and whether it is drawn. */
    .meaning { margin-top: 2rem; }
    .meaning h2 { font-size: 1.15rem; }
    .meaning h3 { font-size: 1rem; margin: 1rem 0 0.4rem; }
    .columns { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
    .statements { list-style: none; padding: 0; margin: 0; font-size: 0.92rem; }
    .statements li { margin: 0.25rem 0; }
    .tag { display: inline-block; min-width: 5.5rem; font-size: 0.8rem; }
    code { font-size: 0.85rem; }
    /* The free-text pipeline, step by step, and the entry form. */
    .pipeline { margin-top: 2rem; }
    .pipeline h2 { font-size: 1.15rem; }
    .pipeline h3 { font-size: 1rem; margin: 1rem 0 0.4rem; }
    .pipeline table { border-collapse: collapse; width: 100%; font-size: 0.9rem; }
    .pipeline td, .pipeline th { border-top: 1px solid var(--border); padding: 0.3rem 0.4rem; text-align: left; vertical-align: top; }
    .label-ai { font-weight: 600; }
    .entry textarea { width: 100%; font: 0.9rem/1.4 monospace; }
    .entry .buttons { display: flex; gap: 0.75rem; align-items: center; margin-top: 0.5rem; }
  `,
  template: `
    <h1>What happened, and what might explain it</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Milestone A: recognizable scenes for one situation and its possible explanations, composed by one stage that a second, unrelated situation uses too.</p>
      <ul class="notes muted">
        <li>Left of the stage: what happened, drawn solid. It never changes with what you tick.</li>
        <li>Right: one possibility at a time, inside a dashed frame marked as possible. Tick another and it rises in; choose which to look at below.</li>
        <li>Situations marked “generated from meaning” have no hand-placed scene: every scene is drawn by rules from the situation’s statements (shown under the stage), with the approved artwork where it fits.</li>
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
          <label class="tier">People and things
            <select (change)="chooseArt($any($event.target).value)" data-stage="art">
              <option value="drawn">Drawn</option>
              @for (s of sets; track s.id) { <option [value]="s.id">{{ s.name }}</option> }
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

      @if (pipelineView(); as pv) {
        <section class="pipeline" data-stage="pipeline">
          <h2>From the text to the scene: each step</h2>
          <p class="label-ai">AI interpretation, unreviewed. {{ pv.marker }}</p>
          <p class="note muted">{{ pv.provenance }}</p>
          <h3>1. The account: each statement, its category computed by code (only ever lowered)</h3>
          <table>
            <tr><th>Label</th><th>Statement</th><th>Derivation</th><th>Words it rests on</th><th>Lowered</th></tr>
            @for (r of pv.statements; track r.id) {
              <tr><td>{{ r.label }}</td><td>{{ r.statement }}</td><td>{{ r.derivation }}</td><td>{{ r.quotes }}</td><td>{{ r.lowered || '—' }}</td></tr>
            }
          </table>
          <h3>2. Grounding: what was refused, because the text doesn't support it</h3>
          <ul class="statements">
            @for (r of pv.refused; track $index) { <li>{{ r }}</li> } @empty { <li class="muted">Nothing refused.</li> }
          </ul>
          <h3>3. Mapping into the representation: what didn't map, and why</h3>
          <ul class="statements">
            @for (r of pv.gaps; track $index) { <li>{{ r }}</li> } @empty { <li class="muted">Everything with a form was mapped.</li> }
          </ul>
          <h3>4. Readings, and who offers them</h3>
          <ul class="statements">
            @for (r of pv.readings; track r.id) { <li><span class="tag muted">{{ r.origin }}</span> {{ r.caption }} · {{ r.count }} statement(s){{ r.why ? ' · ' + r.why : '' }}</li> } @empty { <li class="muted">None: the text offers no options and nothing was suggested. Only the open reading is shown.</li> }
          </ul>
        </section>
      }

      @if (meaningView(); as v) {
        <section class="meaning" data-stage="meaning">
          <h2>The meaning these scenes are generated from</h2>
          <p class="note muted">Nothing on this stage is placed by hand. Each shape is drawn by a rule from one of these statements and cites it; a statement no rule draws is listed as not drawn. Inferred statements are never drawn, and open questions stay open.</p>
          <div class="columns">
            <div>
              <h3>What happened (left)</h3>
              <ul class="statements">@for (s of v.observed; track s.id) { <li><span class="tag muted">{{ s.commitment }}</span> <code>{{ s.text }}</code> {{ s.drawn ? '· drawn' : '· not drawn' }}</li> }</ul>
              <h3>Left open</h3>
              <ul class="statements">@for (s of v.open; track s.id) { <li><span class="tag muted">{{ s.commitment }}</span> <code>{{ s.text }}</code></li> }</ul>
              <h3>Never drawn</h3>
              <ul class="statements">@for (s of v.never; track s.id) { <li><span class="tag muted">{{ s.commitment }}</span> <code>{{ s.text }}</code></li> } @empty { <li class="muted">None in this situation.</li> }</ul>
            </div>
            <div>
              <h3>{{ words()[focus()] }} (right)</h3>
              <ul class="statements">@for (s of v.reading; track s.id) { <li><span class="tag muted">{{ s.commitment }}</span> <code>{{ s.text }}</code> {{ s.drawn ? '· drawn' : '· not drawn' }}</li> } @empty { <li class="muted">Nothing is said: drawn open, as a dashed silhouette.</li> }</ul>
              <h3>How things look</h3>
              <ul class="statements">@for (l of v.looks; track l.id) { <li><code>{{ l.id }}</code>: {{ l.look }}{{ l.known ? '' : ' (no picture: a plain stand-in)' }}</li> }</ul>
            </div>
          </div>
        </section>
      }

      <section class="pipeline entry" data-stage="entry">
        <h2>Your own synthetic text</h2>
        <p class="note muted">Enter a synthetic text (never anyone's real words) and paste the two replies an interpreter would give: the candidate account and the forms. The pipeline runs here, offline. Live interpretation with Gemini isn't available: it needs a separate approval and is spent only under it (docs/paid-requests).</p>
        <label class="tier">Text <textarea rows="2" data-stage="entry-text" [value]="entryText()" (input)="entryText.set($any($event.target).value)"></textarea></label>
        <label class="tier">Replies (JSON) <textarea rows="8" data-stage="entry-json" [value]="entryJson()" (input)="entryJson.set($any($event.target).value)"></textarea></label>
        <div class="buttons">
          <button type="button" (click)="runEntered()" data-stage="entry-run">Run the pipeline offline</button>
          <button type="button" disabled title="Live requests need a separate approval">Interpret with Gemini (not available)</button>
        </div>
        @if (entryProblems().length) {
          <ul class="problems" aria-label="Problems with the replies">@for (p of entryProblems(); track p) { <li>{{ p }}</li> }</ul>
        }
      </section>

      @if (set(); as s) {
        <section class="review" data-stage="review">
          <h2>{{ s.name }}: what was generated, and what the tracer made of it</h2>
          <p class="note muted">Left: the original picture. Right: its trace in three tones, with the silhouette dashed and the anchors marked (blue: where it stands; pink: its raised hand; green: its screen). {{ s.id === 'approved' ? 'Approved: the project owner’s picks, adopted into the Visual System.' : 'All drafts: nothing here is approved.' }}</p>
          @for (row of subjects(); track row.key) {
            <div class="subject">
              <h3>{{ row.key }}</h3>
              <div class="candidates">
                @for (cand of row.list; track $index) {
                  <label class="candidate" [class.picked]="picked(row.key) === $index" [attr.data-stage]="'candidate-' + row.key + '-' + ($index + 1)">
                    @if (row.list.length > 1) {
                      <input type="radio" [name]="'pick-' + row.key" [checked]="picked(row.key) === $index" (change)="pick(row.key, $index)" /> Candidate {{ $index + 1 }}
                    }
                    <span class="pair">
                      <img [src]="cand.original" [alt]="'Original picture of ' + row.key + ', candidate ' + ($index + 1)" />
                      <svg [attr.viewBox]="'0 0 ' + cand.asset.width + ' ' + cand.asset.height" role="img" [attr.aria-label]="'Trace of ' + row.key + ', candidate ' + ($index + 1)">
                        @for (part of cand.asset.parts; track part.tone) { <path [attr.d]="part.d" [attr.fill]="tone[part.tone]" /> }
                        @if (cand.asset.outline) { <path [attr.d]="cand.asset.outline" fill="none" stroke="#c2410c" stroke-width="4" stroke-dasharray="16 12" /> }
                        @if (screenOf(cand); as b) { <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" fill="none" stroke="#16a34a" stroke-width="6" /> }
                        @for (a of anchorsOf(cand); track a.name) { <circle [attr.cx]="a.at[0]" [attr.cy]="a.at[1]" r="16" [attr.fill]="a.colour" stroke="#fff" stroke-width="5" /> }
                      </svg>
                    </span>
                    <p class="facts muted">{{ cand.asset.origin.kind === 'generated' ? cand.asset.origin.model : 'authored' }} · {{ sizeOf(cand) }} KB traced{{ referenceOf(cand) }}</p>
                  </label>
                }
              </div>
            </div>
          }
        </section>
      }
    }
  `,
})
export class LabStagePage {
  protected readonly env = inject(AppEnvironment);
  protected readonly list = signal<Scenario[]>([...scenarios(), ...generatedScenarios(), ...freeTextScenarios(), ...liveScenarios(), ...evalScenarios()]);
  protected get all(): Scenario[] {
    return this.list();
  }
  protected readonly none = NONE;
  protected readonly scheme = signal<SurfaceScheme>('light');
  protected readonly scenario = signal<Scenario>(this.list()[0]);
  protected readonly words = computed(() => this.scenario().words);
  protected readonly ticked = signal<string[]>([]);
  protected readonly focus = signal<string>(this.list()[0].first);

  protected readonly others = computed(() => this.scenario().spec.possibilities.filter((p) => p.id !== this.scenario().first));
  /** The first reading, then each ticked one, in the list's order. */
  protected readonly shown = computed(() => [this.scenario().first, ...this.others().map((p) => p.id).filter((id) => this.ticked().includes(id))]);

  /** Drawn objects, or a set of prepared art in their place, with the candidate picked for each subject. */
  protected readonly sets = ART_SETS;
  protected readonly art = signal<string>('drawn');
  protected readonly set = computed(() => this.sets.find((s) => s.id === this.art()));
  protected readonly picks = signal<Picks>({});
  protected readonly subjects = computed(() => Object.entries(this.set()?.subjects ?? {}).map(([key, list]) => ({ key: key as PreparedKey, list: list as readonly Candidate[] })));
  protected readonly tone: Record<string, string> = { lit: '#d4d4d4', base: '#8a8a8a', shade: '#3d3d3d' };

  protected readonly composed = computed(() => {
    const s = this.scenario();
    const focus = this.focus();
    usePrepared(this.set(), this.picks());
    const alt = `${s.words['observed']} ${s.words[focus] ? `Possibly: ${s.words[focus]}` : ''} (${s.words['note']})`;
    return composeStage(s.spec, { shown: this.shown(), focus }, s.words, alt);
  });
  protected readonly problems = computed(() => {
    const c = this.composed();
    return [...validateScene(c.scene, lookupOf(c)), ...spacingWarnings(c.scene, lookupOf(c))];
  });

  /** For a generated situation: its statements, how firmly each is held, and whether the scenes draw it. */
  protected readonly meaningView = computed(() => {
    const m = this.scenario().meaning;
    if (!m) return null;
    const text = (s: Statement) => `${s.say.p}(${Object.entries(s.say).filter(([k]) => k !== 'p').map(([, v]) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v))).join(', ')})`;
    const box = { x: 0, y: 0, w: 400, h: 268 };
    const observedEls = depictObserved(m, box);
    const notObserved = new Set(undrawn(m.rep.statements.filter((s) => s.commitment !== 'possible'), observedEls));
    const reading = m.readings[this.focus()];
    const readingEls = reading ? depictReading(m, this.focus(), box) : [];
    const notReading = new Set(reading ? undrawn(reading.statements, readingEls) : []);
    const elements = [...m.rep.elements, ...(reading?.elements ?? [])];
    const looks = { ...m.looks, ...reading?.looks };
    return {
      observed: m.rep.statements.filter((s) => drawable(s) && s.commitment !== 'possible').map((s) => ({ id: s.id, commitment: s.commitment, text: text(s), drawn: !notObserved.has(s.id) })),
      open: m.rep.statements.filter((s) => s.commitment === 'unknown' || s.say.p === 'alternatives').map((s) => ({ id: s.id, commitment: s.commitment, text: text(s) })),
      never: m.rep.statements.filter((s) => !drawable(s) && s.commitment !== 'unknown').map((s) => ({ id: s.id, commitment: s.commitment, text: text(s) })),
      reading: (reading?.statements ?? []).map((s) => ({ id: s.id, commitment: s.commitment, text: text(s), drawn: !notReading.has(s.id) })),
      looks: elements.filter((e) => looks[e.id] || e.kind === 'presence').map((e) => ({ id: e.id, look: looks[e.id] ?? 'figure', known: KNOWN_LOOKS.includes(looks[e.id] ?? 'figure') })),
    };
  });

  /** For a free-text situation: every step of its interpretation, as the page shows it. */
  protected readonly pipelineView = computed(() => {
    const i = this.scenario().interpreted;
    if (!i) return null;
    const g = i.grounded;
    const p = g.provenance;
    const who = this.scenario().source === 'entered' ? 'entered here, by hand' : p.author === 'model' ? `model ${p.model}` : 'written by the assistant as an offline fixture';
    return {
      marker: g.marker,
      provenance: `${who} · ${p.date} · ${g.label}`,
      statements: i.validation.statements.map((v) => {
        const c = i.candidate.statements.find((x) => x.id === v.id)!;
        return { id: v.id, label: v.label, statement: c.statement, derivation: c.derivation, quotes: c.quotes.map((q) => `“${q}”`).join(' '), lowered: v.demotions.map((d) => `${d.from}→${d.to}: ${d.why}`).join('; ') };
      }),
      refused: [...g.refused.map((r) => `element ${r.id}: ${r.why}`), ...g.dropped.map((r) => `${r.statement}: ${r.why}`)],
      gaps: [...g.mapping.gaps.map((x) => `${x.id}: ${x.why}`), ...g.mapping.refused],
      readings: g.readings.map((r) => ({ id: r.id, origin: r.origin === 'text' ? 'the text' : 'AI suggestion', caption: r.caption, count: r.statements.length, why: g.readingGaps.filter((x) => x.reading === r.id).map((x) => x.why).join('; ') })),
    };
  });

  // A text entered here, with its replies: run offline, added to the list, and shown.
  protected readonly entryText = signal('');
  protected readonly entryJson = signal(exampleReplies());
  protected readonly entryProblems = signal<string[]>([]);
  protected runEntered(): void {
    const { scenario, problems } = enteredScenario(this.entryText(), this.entryJson());
    this.entryProblems.set(problems);
    if (!scenario) return;
    this.list.update((l) => [...l, scenario]);
    this.choose(scenario.id);
  }

  constructor() {
    // Unticking the one looked at goes back to the first reading.
    effect(() => {
      if (!this.shown().includes(this.focus())) this.focus.set(this.scenario().first);
    });
  }

  protected chooseArt(id: string): void {
    this.art.set(id);
    this.picks.set({});
  }

  protected picked(key: PreparedKey): number {
    return this.picks()[key] ?? 0;
  }

  protected pick(key: PreparedKey, k: number): void {
    this.picks.update((p) => ({ ...p, [key]: k }));
  }

  /** The anchors to mark on a trace: where it stands, its raised hand. */
  protected anchorsOf(cand: Candidate): { name: string; at: readonly number[]; colour: string }[] {
    const colours: Record<string, string> = { foot: '#1f6fd1', reach: '#d1287a' };
    return Object.entries(cand.asset.anchors)
      .filter(([name]) => colours[name])
      .map(([name, at]) => ({ name, at, colour: colours[name] }));
  }

  /** Its screen, as a box, when it has one. */
  protected screenOf(cand: Candidate): { x: number; y: number; w: number; h: number } | undefined {
    const [tl, br] = [cand.asset.anchors['screen-tl'], cand.asset.anchors['screen-br']];
    return tl && br ? { x: tl[0], y: tl[1], w: br[0] - tl[0], h: br[1] - tl[1] } : undefined;
  }

  protected sizeOf(cand: Candidate): number {
    return Math.round(JSON.stringify(cand.asset).length / 1024);
  }

  protected referenceOf(cand: Candidate): string {
    const o = cand.asset.origin;
    return o.kind === 'generated' && o.reference ? ` · made with reference ${o.reference.path.split('/').pop()}` : '';
  }

  protected choose(id: string): void {
    const s = this.list().find((x) => x.id === id)!;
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
