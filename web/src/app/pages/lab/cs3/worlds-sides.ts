import { Component, computed, input } from '@angular/core';

import { CLUES, STORIES, nudge, responseText } from './worlds-data';
import { WorldsReplies } from './worlds-replies';
import { WorldsState } from './worlds-state';

/**
 * Direction A, "Possible sides" (docs/cs3-experience-proposal.md §4, §5): the controls beside the
 * picture. Open possible stories on the side you can't see; once your own and enough others are open,
 * try what you could find out, and watch which stories each clue moves. Opening and trying are held on
 * the page only.
 */
@Component({
  selector: 'app-worlds-sides',
  imports: [WorldsReplies],
  styles: `
    :host { display: block; }
    .group { border: 0; padding: 0; margin: 0 0 1rem; }
    .group legend { font-weight: 600; margin-bottom: 0.4rem; }
    .list { display: flex; flex-direction: column; gap: 0.35rem; }
    .list button { font: inherit; text-align: left; padding: 0.45rem 0.65rem; border-radius: 8px; border: 1px solid var(--border);
                   background: transparent; color: inherit; cursor: pointer; }
    .list button[aria-pressed='true'] { border-color: var(--accent); border-width: 2px; padding: calc(0.45rem - 1px) calc(0.65rem - 1px); }
    .tag { color: var(--muted); font-size: 0.85rem; }
    .seen-mark { color: var(--muted); font-size: 0.85rem; }
    .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; margin: 0.5rem 0 1rem; }
    .premise { color: var(--muted); font-size: 0.9rem; margin: 0.25rem 0 0; }
    .hint { color: var(--muted); margin: 0 0 0.5rem; }
  `,
  template: `
    <fieldset class="group">
      <legend>Open a possible story</legend>
      <p class="hint">It’s drawn on the side you can’t see.</p>
      <div class="list">
        @for (s of stories; track s.id) {
          <button type="button" [attr.aria-pressed]="state().open() === s.id" (click)="openStory(s.id)" [attr.data-worlds]="'open-' + s.id">
            {{ s.reading }}@if (s.id === state().first()) {<span class="tag"> · your first reading</span>}@if (state().opened().includes(s.id) && state().open() !== s.id) {<span class="seen-mark"> · opened</span>}
          </button>
        }
      </div>
    </fieldset>

    @if (state().seenEnough()) {
      <p class="note" role="status" data-worlds="same">From where you stood, these {{ state().opened().length }} looked exactly the same.</p>

      <fieldset class="group">
        <legend>What could you find out?</legend>
        <div class="list">
          @for (c of clues; track c.id) {
            <button type="button" [attr.aria-pressed]="state().clue()?.id === c.id" (click)="tryClue(c.id)" [attr.data-worlds]="'clue-' + c.id">
              {{ c.label }}
            </button>
          }
        </div>
      </fieldset>
      @if (state().clue(); as c) {
        <div class="note" role="status" data-worlds="response">
          <p>{{ response() }}</p>
          @if (c.premise) { <p class="premise">{{ c.premise }}</p> }
        </div>
        @if (c.asks) { <app-worlds-replies /> }
      }
      @if (prompt(); as p) { <p class="hint" data-worlds="nudge">{{ p }}</p> }
    }
  `,
})
export class WorldsSides {
  readonly state = input.required<WorldsState>();
  protected readonly stories = STORIES;
  protected readonly clues = CLUES;
  protected readonly response = computed(() => {
    const c = this.state().clue();
    return c ? responseText(c) : '';
  });
  protected readonly prompt = computed(() => nudge(this.state().tried()));

  /** Opens a story; pressing the open one again closes the side you can't see. */
  protected openStory(id: string): void {
    const s = this.state();
    s.open.set(s.open() === id ? null : id);
    if (!s.opened().includes(id)) s.opened.update((ids) => [...ids, id]);
  }

  protected tryClue(id: string): void {
    const s = this.state();
    s.tried.update((ids) => [...ids, id]);
    if (id === 'ask') s.asked.set(true);
  }
}
