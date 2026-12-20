import { DestroyRef, Injectable, Signal, signal } from '@angular/core';

/**
 * Lets the page shown ask the app shell for a wider column while it needs one. The Lab's earlier
 * versions of CS3 ask for it while their picture sits beside the exercise (cs3-lab-runner.ts). The shell widens its own column (app.css,
 * `main.stage`), so nothing is sized from the window's full width, which includes the scrollbar.
 */
@Injectable({ providedIn: 'root' })
export class PageWidth {
  readonly stage = signal(false);
}

/**
 * CS3's picture sits beside the exercise from 1600px (your choice, 2026-12-10): there the shell's 100rem
 * column, split 46 : 54, gives the text about 700px and the picture 820px or more, so the picture's smallest
 * words (13 of its 960 units) are 11px or more.
 */
export const SIDE_BY_SIDE = '(min-width: 1600px)';

/** Whether a media query matches, kept current until `destroyRef` ends. False where there is no matchMedia. */
export function mediaMatches(query: string, destroyRef: DestroyRef): Signal<boolean> {
  const list = typeof matchMedia === 'function' ? matchMedia(query) : null;
  const matches = signal(list?.matches ?? false);
  const update = (e: MediaQueryListEvent) => matches.set(e.matches);
  list?.addEventListener?.('change', update);
  destroyRef.onDestroy(() => list?.removeEventListener?.('change', update));
  return matches.asReadonly();
}
