import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, effect, inject, input, viewChild } from '@angular/core';

import type { Sounding } from './guide-hearing';
import type { Mood, Place } from './guide-wave';
import { LOOKS, WaveMotion, wavePainter } from './guide-wave';

/**
 * A Conversation Guide (Lab only): the dark green room around the conversation, with the wave behind it
 * (guide-wave.ts). It colours the whole window while the Guide is open, the app's own header and footer
 * included, always dark, and gives everything back when the person leaves. The wave is decoration for a
 * screen reader: the sentence under it says whose turn it is.
 */
@Component({
  selector: 'app-guide-room',
  encapsulation: ViewEncapsulation.None,
  host: { 'aria-hidden': 'true' },
  styles: `
    html.guide-room {
      color-scheme: dark;
      --bg: #06221f; --text: #ecf8f3; --muted: #accfc4; --border: #a9ecd34d; --accent: #9be8cc;
      --guide-serif: 'Sitka Text', Georgia, serif; --guide-serif-large: 'Sitka Display', 'Sitka Heading', Georgia, serif;
      --glass: #bdf5e014; --panel: #07302be8;
    }
    html.guide-room app-guide-room canvas { position: fixed; inset: 0; z-index: -1; width: 100%; height: 100%; }
    html.guide-room header { align-items: center; border-bottom: 0; padding: 0.7rem 2.25rem; font-size: 0.95rem; }
    html.guide-room header nav a, html.guide-room .brand { font-weight: 500; }
    html.guide-room .env-badge { border: 1px solid var(--border); border-radius: 999px; font-weight: 400; padding: 0.05rem 0.65rem; }
    html.guide-room main { max-width: none; padding: 0; }
    html.guide-room footer { max-width: none; padding: 1rem 2.25rem; }
    html.guide-room main button { border-radius: 999px; background: linear-gradient(#c9fbe91f, #c9fbe90a); box-shadow: inset 0 1px #e2fff31a; transition: background-color 0.3s, border-color 0.3s; }
    html.guide-room main button:hover:not(:disabled) { background-color: #bdf5e01f; }
    html.guide-room main button.primary { background: linear-gradient(#b4f3da, #83dcbd); border-color: transparent; box-shadow: 0 6px 34px #5fe0b538; color: #04241e; }
    html.guide-room main button.primary:hover:not(:disabled) { background: linear-gradient(#c6f9e4, #93e6c9); }
    html.guide-room main textarea { border: 1px solid var(--border); border-radius: 14px; background: #02121180; color: var(--text); }
    @media (forced-colors: active) { html.guide-room app-guide-room canvas { display: none; } }
  `,
  template: `<canvas #canvas></canvas>`,
})
export class GuideRoom {
  readonly mood = input.required<Mood>();
  /** How the voice whose turn it is sounds now, or null. Asked for with every picture. */
  readonly sound = input.required<() => Sounding | null>();
  /** The time to correct, in milliseconds, while it runs. */
  readonly left = input<number | null>(null);
  /** The space on the page that the wave flows through. */
  readonly slot = input<HTMLElement>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    const html = inject(DOCUMENT).documentElement;
    const destroyed = inject(DestroyRef);
    html.classList.add('guide-room');
    destroyed.onDestroy(() => html.classList.remove('guide-room'));

    let since = 0;
    effect(() => {
      if (this.left() !== null) since = performance.now();
    });

    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      let paint = wavePainter(canvas);
      if (!paint) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)');
      const motion = new WaveMotion();
      let last = performance.now();
      let shown = '';
      let next = 0;
      const frame = (now: number) => {
        next = requestAnimationFrame(frame);
        const mood = this.mood();
        // The slow moods need fewer pictures, which leaves the computer to the voices.
        if (!LOOKS[mood][2] && LOOKS[mood][1] < 0.1 && now - last < 30) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const place = this.place(canvas);
        if (still.matches) {
          const now = [mood, ...Object.values(place)].join();
          if (now === shown) return;
          shown = now;
          motion.settle(mood);
        } else {
          shown = '';
          const left = this.left();
          motion.step(dt, mood, this.sound()(), left === null ? null : Math.max(0, 1 - (now - since) / left), place);
        }
        paint?.(motion, place);
      };
      canvas.addEventListener('webglcontextlost', (e) => (e.preventDefault(), (paint = null)));
      canvas.addEventListener('webglcontextrestored', () => ((paint = wavePainter(canvas)), (shown = '')));
      next = requestAnimationFrame(frame);
      destroyed.onDestroy(() => cancelAnimationFrame(next));
    });
  }

  private place(canvas: HTMLCanvasElement): Place {
    const [width, height] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    const at = this.slot()?.getBoundingClientRect();
    if (!at) return { width, height, y: height * 0.68, scale: 1, middle: 0.5, column: 0.26 };
    // The wave was drawn for a space 250 px high.
    return { width, height, y: at.top + at.height / 2, scale: at.height / 250, middle: (at.left + at.width / 2) / width, column: at.width / 2 / width };
  }
}
