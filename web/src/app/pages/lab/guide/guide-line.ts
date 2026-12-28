import { Component, computed, input } from '@angular/core';

/**
 * A Conversation Guide (Lab only): the line that shows whose turn it is. It moves with the person's real
 * voice, so they can see they're heard, and with the Guide's. While there's time to correct, it shortens
 * until the words are sent. Otherwise it's still. The words beside it say the same.
 */
@Component({
  selector: 'app-guide-line',
  host: { 'aria-hidden': 'true', '[class.guide]': "who() === 'guide'", '[class.person]': "who() === 'person'" },
  styles: `
    :host { display: flex; align-items: center; justify-content: center; gap: 4px; height: 3.5rem; color: var(--border); }
    :host(.person) { color: var(--accent); }
    :host(.guide) { color: var(--muted); }
    i { flex: 0 0 4px; height: 100%; border-radius: 2px; background: currentColor; transform: scaleY(var(--h)); transition: transform 0.1s linear, background-color 0.4s; }
    .left { width: 28rem; max-width: 100%; height: 3px; border-radius: 2px; background: var(--accent); animation: shorten linear forwards; }
    @keyframes shorten { to { width: 0; } }
    @media (prefers-reduced-motion: reduce) { .left { animation: none !important; } i { transition: none; } }
  `,
  template: `
    @if (left(); as ms) {
      <div class="left" [style.animation-duration.ms]="ms" data-guide="line-left"></div>
    } @else {
      @for (h of heights(); track $index) { <i [style.--h]="h"></i> }
    }
  `,
})
export class GuideLine {
  readonly levels = input.required<readonly number[]>();
  readonly who = input<'person' | 'guide' | null>(null);
  readonly left = input<number | null>(null);
  /** The newest sound is in the middle and moves outwards, the same on both sides. */
  protected readonly heights = computed(() => {
    const half = this.levels().slice(-this.levels().length / 2);
    return [...half, ...[...half].reverse()].map((v) => (0.055 + 0.945 * v ** 1.6).toFixed(3));
  });
}
