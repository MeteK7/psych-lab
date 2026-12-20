import { Component, computed, input } from '@angular/core';

import { CLUES, LEVEL_WORDS, STORIES, Story, alsoIn, level, story } from './worlds-data';
import { WorldsReplies } from './worlds-replies';
import { WorldsState } from './worlds-state';

/** The signs of direction C: the clues as expectations; asking comes apart, as the one sign you can cause. */
const SIGNS = CLUES.filter((c) => !c.asks);

/**
 * Direction C, "If it were true…" (docs/cs3-experience-proposal.md §4): the controls. The viewer picks
 * what they'd expect to notice if their reading were true, then compares other possible stories; the
 * comparison (`WorldsCompare`) shows where those signs would show anyway. Held on the page only.
 */
@Component({
  selector: 'app-worlds-if-true',
  imports: [WorldsReplies],
  styles: `
    :host { display: block; }
    .group { border: 0; padding: 0; margin: 0 0 1rem; }
    .group legend { font-weight: 600; margin-bottom: 0.4rem; }
    .check { display: flex; gap: 0.5rem; align-items: flex-start; margin-bottom: 0.4rem; }
    .list { display: flex; flex-direction: column; gap: 0.35rem; }
    .list button { font: inherit; text-align: left; padding: 0.45rem 0.65rem; border-radius: 8px; border: 1px solid var(--border);
                   background: transparent; color: inherit; cursor: pointer; }
    .list button[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; padding: calc(0.45rem - 1px) calc(0.65rem - 1px); }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; margin: 0.5rem 0 1rem; }
    .hint { color: var(--muted); margin: 0 0 0.5rem; }
    .ask { font: inherit; padding: 0.45rem 0.65rem; border-radius: 8px; border: 1px solid var(--border); background: transparent; color: inherit; cursor: pointer; }
    .ask[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; }
  `,
  template: `
    <fieldset class="group">
      <legend>If “{{ reading() }}” were true, what would you expect to notice?</legend>
      <p class="hint">Pick any you’d expect.</p>
      @for (c of signs; track c.id) {
        <label class="check">
          <input type="checkbox" [checked]="state().signs().includes(c.id)" (change)="toggle(c.id)" [attr.data-worlds]="'sign-' + c.id" />
          I’d expect {{ c.expect }}
        </label>
      }
    </fieldset>

    @if (state().signs().length) {
      <fieldset class="group">
        <legend>Compare with another possible story</legend>
        <div class="list">
          @for (s of others(); track s.id) {
            <button type="button" [attr.aria-pressed]="state().compared().includes(s.id)" (click)="compare(s.id)" [attr.data-worlds]="'compare-' + s.id">{{ s.reading }}</button>
          }
        </div>
      </fieldset>
    }

    @if (state().comparedEnough()) {
      <p class="note" role="status" data-worlds="overlap">{{ overlap() }}</p>
      @if (!anySeparates()) {
        <p class="hint" data-worlds="nudge">Is there a sign that only one of these stories would show? Try adding one above.</p>
      }
      <p>There’s one sign you can cause rather than wait for:</p>
      <button type="button" class="ask" [attr.aria-pressed]="state().asked()" (click)="state().asked.set(true)" data-worlds="ask">Ask: “All good? No rush.”</button>
      @if (state().asked()) { <app-worlds-replies /> }
    }
  `,
})
export class WorldsIfTrue {
  readonly state = input.required<WorldsState>();
  protected readonly signs = SIGNS;
  protected readonly reading = computed(() => {
    const f = this.state().first();
    return f ? story(f).reading : '';
  });
  /** The other stories, in the fixed order. */
  protected readonly others = computed(() => STORIES.filter((s) => s.id !== this.state().first()));

  /** How many of the viewer's signs would show in every story they compared. */
  protected readonly overlap = computed(() => {
    const s = this.state();
    const mine = s.first()!;
    const compared = s.compared();
    const picked = s.signs().map((id) => SIGNS.find((c) => c.id === id)!);
    const anyway = picked.filter((c) => compared.every((o) => alsoIn(c, mine).some((x) => x.id === o)));
    const n = picked.length;
    if (anyway.length === n) return n === 1 ? 'The sign you’d expect if you were right would show in every other story you compared too.' : `All ${n} signs you’d expect if you were right would show in every other story you compared too.`;
    if (!anyway.length) return 'Each sign you picked would show less, or not at all, in at least one other story you compared.';
    return `${anyway.length} of the ${n} signs you’d expect if you were right would show in every other story you compared too.`;
  });
  protected readonly anySeparates = computed(() => {
    const s = this.state();
    return s.signs().some((id) => s.compared().some((o) => level(SIGNS.find((c) => c.id === id)!, s.first()!) - level(SIGNS.find((c) => c.id === id)!, o) >= 2));
  });

  protected toggle(id: string): void {
    this.state().signs.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected compare(id: string): void {
    this.state().compared.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
}

/**
 * Direction C's comparison, beside the controls: one row per sign the viewer picked, one column for
 * their reading and one for each story compared, in the fixed order. Each cell says how expected the
 * sign is in that story, in a mark and in words for assistive technology; the row says where it would
 * show anyway.
 */
@Component({
  selector: 'app-worlds-compare',
  styles: `
    :host { display: block; margin-bottom: 1rem; }
    table { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
    th, td { border: 1px solid var(--border); padding: 0.4rem 0.5rem; text-align: center; vertical-align: middle; }
    th.sign, td.sign { text-align: left; }
    th.mine { border-width: 2px; border-color: var(--accent); }
    .dot { display: inline-block; border-radius: 50%; background: var(--accent); vertical-align: middle; }
    .dot.none { background: transparent; border: 1.5px dashed var(--muted); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .row-note { color: var(--muted); font-size: 0.85rem; text-align: left; }
    caption { text-align: left; font-weight: 600; margin-bottom: 0.4rem; }
    .empty { color: var(--muted); border: 1px dashed var(--border); border-radius: 8px; padding: 0.75rem; }
  `,
  template: `
    @if (rows().length) {
      <table data-worlds="compare">
        <caption>Where would these signs show?</caption>
        <thead>
          <tr>
            <th class="sign" scope="col">Sign</th>
            @for (s of columns(); track s.id) {
              <th scope="col" [class.mine]="s.id === state().first()">{{ s.short }}@if (s.id === state().first()) {<br /><span class="row-note">your reading</span>}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (r of rows(); track r.id) {
            <tr>
              <td class="sign">I’d expect {{ r.expect }}<br /><span class="row-note">{{ r.note }}</span></td>
              @for (cell of r.cells; track cell.id) {
                <td [attr.data-worlds]="'cell-' + r.id + '-' + cell.id">
                  <span class="dot" [class.none]="cell.level === 0" [style.width.px]="size(cell.level)" [style.height.px]="size(cell.level)" aria-hidden="true"></span>
                  <span class="sr">{{ cell.words }}</span>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p class="empty">Pick the signs you’d expect: they appear here, with the stories you compare.</p>
    }
  `,
})
export class WorldsCompare {
  readonly state = input.required<WorldsState>();
  protected readonly columns = computed<Story[]>(() => {
    const s = this.state();
    return STORIES.filter((x) => x.id === s.first() || s.compared().includes(x.id));
  });
  protected readonly rows = computed(() => {
    const s = this.state();
    const mine = s.first();
    if (!mine) return [];
    return s.signs().map((id) => {
      const c = SIGNS.find((x) => x.id === id)!;
      const others = this.columns().filter((x) => x.id !== mine);
      const anyway = others.filter((o) => alsoIn(c, mine).some((x) => x.id === o.id));
      const note = !others.length
        ? ''
        : anyway.length === others.length
          ? 'Would show about as much in every story compared.'
          : `Would show less, or not at all, in: ${others.filter((o) => !anyway.includes(o)).map((o) => o.short).join(', ')}.`;
      return { id, expect: c.expect, note, cells: this.columns().map((x) => ({ id: x.id, level: level(c, x.id), words: `${x.short}: ${LEVEL_WORDS[level(c, x.id)]}` })) };
    });
  });

  /** A mark's size by how expected the sign is: equal steps, so no story's mark is drawn larger than its level. */
  protected size(l: number): number {
    return l === 0 ? 14 : 6 + l * 3;
  }
}
