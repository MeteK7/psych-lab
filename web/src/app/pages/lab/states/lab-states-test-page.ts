import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Composed, InteractiveFigure, Values } from '../../../shared/visual';
import { AppEnvironment } from '../../../shared/app-environment';
import { ASSETS } from './catalogue';
import { Mode, Pair, Situation, pairPictures, pairsOf } from './compose';
import { BUILT_WITH } from './situations';
import { UNSEEN } from './unseen';

const NONE: Values = {};

interface Question {
  key: string;
  says: string;
  about: string;
  modes: Mode[];
  same: boolean;
  /** In the order shown. */
  pictures: { fig: Composed; right: boolean }[];
}

/** The same order every time, and not one anyone chose. */
const scatter = (key: string) => [...key].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

function questionsOf(situations: readonly Situation[]): Question[] {
  const all = situations.flatMap((s) =>
    pairsOf(s).flatMap((p: Pair) => {
      const seen = new Map<string, Question>();
      for (const mode of ['described', 'icons'] as const) {
        const { so, not, same } = pairPictures(p, mode, ASSETS);
        const as = JSON.stringify([so.scene.layers, not.scene.layers]);
        const had = seen.get(as);
        if (had) {
          had.modes.push(mode);
          continue;
        }
        const key = `${s.id}.${p.id}.${mode}`;
        const pictures = [{ fig: so, right: true }, { fig: not, right: false }];
        seen.set(as, { key, says: p.says, about: s.meaning.words['observed'], modes: [mode], same, pictures: scatter(key) % 2 ? pictures.reverse() : pictures });
      }
      return [...seen.values()];
    }),
  );
  return all.sort((a, b) => scatter(`${a.key}!`) - scatter(`${b.key}!`));
}

/**
 * The words-hidden test (2026-12-11, Lab only): each statement about how something is, or when, beside a
 * picture of it and one of its opposite, with no words in either. Two that look the same count as wrong.
 * Nothing is saved or sent.
 */
@Component({
  selector: 'app-lab-states-test-page',
  imports: [InteractiveFigure, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    /* Wider than the page's text, so what is small in a picture can be seen. */
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: min(94vw, 1600px); margin-left: calc(50% - min(47vw, 800px)); }
    button { font: inherit; padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--border); background: transparent; color: inherit; cursor: pointer; }
    .pair button { margin-top: 0.4rem; }
    h2 { margin-top: 0.5rem; }
    label { font-size: 0.9rem; }
    select { font: inherit; }
  `,
  template: `
    <h1>The words-hidden test</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Which picture shows what the sentence says? Neither has any words. <a routerLink="/lab/states">Back to the pictures</a></p>
      @if (sets.length > 1) {
        <label>Situations
          <select (change)="start($any($event.target).value)" data-test="set">@for (x of sets; track x.id) { <option [value]="x.id" [selected]="x.id === set()">{{ x.name }}</option> }</select>
        </label>
      }
      @if (q(); as it) {
        <p class="muted">{{ at() + 1 }} of {{ questions().length }} · {{ it.about }}</p>
        <h2 data-test="says">{{ it.says }}</h2>
        <div class="pair">
          @for (p of it.pictures; track $index) {
            <div>
              <div class="panel light"><app-vis-interactive [composed]="p.fig" [values]="none" controlledBy="native" scheme="light" [attr.data-test]="'picture-' + $index" /></div>
              <button type="button" (click)="pick(p.right)" [attr.data-test]="'pick-' + $index">This one</button>
            </div>
          }
        </div>
        <p><button type="button" (click)="pick(null)" data-test="neither">I can’t tell</button></p>
      } @else {
        <h2 data-test="result">{{ described().right }} of {{ described().of }} right ({{ described().percent }}%)</h2>
        <p>With icons alone, and no thing described by hand: {{ icons().right }} of {{ icons().of }} ({{ icons().percent }}%).</p>
        <ul data-test="answers">
          @for (x of questions(); track x.key; let i = $index) {
            <li>{{ x.says }} — {{ x.same ? 'the two pictures look the same: counted as wrong' : picks()[i] === true ? 'right' : picks()[i] === null ? 'couldn’t tell' : 'wrong' }} ({{ x.modes.length > 1 ? 'icons only, and described: the same picture' : x.modes[0] === 'icons' ? 'icons only' : 'with a described thing' }})</li>
          }
        </ul>
        <button type="button" (click)="start(set())">Start again</button>
      }
    }
  `,
})
export class LabStatesTestPage {
  protected readonly env = inject(AppEnvironment);
  protected readonly none = NONE;
  protected readonly sets: readonly { id: string; name: string; situations: readonly Situation[] }[] = [...(UNSEEN.length ? [{ id: 'unseen', name: 'Unseen', situations: UNSEEN }] : []), { id: 'built', name: 'Built with (doesn’t count)', situations: BUILT_WITH }];
  protected readonly set = signal(this.sets[0].id);
  protected readonly questions = computed(() => questionsOf(this.sets.find((x) => x.id === this.set())!.situations));
  protected readonly picks = signal<(boolean | null)[]>([]);
  /** Two that look the same aren't asked: they are already wrong. */
  protected readonly at = computed(() => {
    let i = this.picks().length;
    while (this.questions()[i]?.same) i++;
    return i;
  });
  protected readonly q = computed<Question | undefined>(() => this.questions()[this.at()]);
  protected readonly described = computed(() => this.score('described'));
  protected readonly icons = computed(() => this.score('icons'));

  protected pick(right: boolean | null): void {
    const at = this.at();
    this.picks.update((all) => [...all, ...Array.from({ length: at - all.length }, () => null), right]);
  }

  /** Each way of drawing is scored by itself: a picture both ways share counts for both. */
  private score(mode: Mode): { right: number; of: number; percent: number } {
    const mine = this.questions().flatMap((x, i) => (x.modes.includes(mode) ? [!x.same && this.picks()[i] === true] : []));
    const right = mine.filter(Boolean).length;
    return { right, of: mine.length, percent: Math.round((100 * right) / Math.max(1, mine.length)) };
  }

  protected start(id: string): void {
    this.set.set(id);
    this.picks.set([]);
  }
}
