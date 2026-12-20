import { Component, computed, input, model } from '@angular/core';

import { words } from './cs-not-enough-rules';

/**
 * The person's own text, word by word: each word can be marked, or unmarked again. Every word is a native
 * button, so it works with the keyboard and screen readers; with a mouse, dragging marks several at once.
 * It only notes which words were marked: nothing reads or judges them. Short words ("I", "so") are at least 24px wide, the smallest accessible target.
 */
@Component({
  selector: 'app-word-marks',
  host: { '(document:pointerup)': 'release()' },
  template: `
    <div class="text" role="group" [attr.aria-label]="label()">
      @for (word of all(); track $index; let i = $index) {
        <button type="button" [attr.aria-pressed]="marked().includes(i)" (pointerdown)="press($event, i)" (pointerenter)="over($event, i)" (click)="click($event, i)">{{ word }}</button>
      }
    </div>
  `,
  styles: `
    .text { display: flex; flex-wrap: wrap; row-gap: 0.35rem; padding: 0.75rem 0.875rem; margin: 0 0 1rem; border: 1px solid var(--border);
            border-radius: 8px; font-size: 1.1rem; user-select: none; touch-action: manipulation; }
    button { font: inherit; color: inherit; background: transparent; border: 0; border-bottom: 2px solid transparent; border-radius: 0; padding: 0.1rem 0.16rem; min-width: 24px; min-height: 24px; margin: 0; cursor: pointer; overflow-wrap: anywhere; }
    button:hover { border-bottom-color: var(--border); background: transparent; }
    button[aria-pressed='true'] { background: color-mix(in srgb, var(--accent) 18%, transparent); border-bottom-color: var(--accent); }
  `,
})
export class WordMarks {
  readonly text = input.required<string>();
  readonly label = input.required<string>();
  readonly marked = model<readonly number[]>([]);

  protected readonly all = computed(() => words(this.text()));
  /** A drag: the word it started on, and whether it marks or unmarks. */
  private drag: { from: number; mark: boolean } | null = null;

  protected press(event: PointerEvent, i: number): void {
    if (event.button !== 0) return;
    this.drag = { from: i, mark: !this.marked().includes(i) };
    this.set(i, i, this.drag.mark);
  }

  /** Everything between the first word and this one: a quick drag doesn't pass over every word. */
  protected over(event: PointerEvent, i: number): void {
    // Let go outside the window: the drag is over.
    if (event.buttons === 0) this.release();
    if (this.drag) this.set(Math.min(this.drag.from, i), Math.max(this.drag.from, i), this.drag.mark);
  }

  /** Keyboard and screen reader (detail 0). With a pointer, press() has already changed the word. */
  protected click(event: MouseEvent, i: number): void {
    if (event.detail === 0) this.set(i, i, !this.marked().includes(i));
  }

  protected release(): void {
    this.drag = null;
  }

  private set(from: number, to: number, mark: boolean): void {
    const rest = this.marked().filter((x) => x < from || x > to);
    const range = mark ? Array.from({ length: to - from + 1 }, (_, k) => from + k) : [];
    this.marked.set([...rest, ...range].sort((x, y) => x - y));
  }
}
