import { Component, input, output } from '@angular/core';

import type { GuideText } from './guide-text';
import type { Moment, Try } from './guide-tries';

/** A Conversation Guide (Lab only): the person chooses which answer to try again. The page doesn't say where it went wrong. */
@Component({
  selector: 'app-guide-moments',
  styles: `
    h2 { font-size: 1.05rem; margin: 0 0 0.5rem; }
    ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
    li { border-top: 1px solid var(--border); padding: 0.6rem 0; }
    p { margin: 0 0 0.35rem; overflow-wrap: anywhere; white-space: pre-wrap; }
    .line { font-size: 0.9rem; color: var(--muted); }
    .buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.5rem; }
  `,
  template: `
    <h2>{{ t().whichAnswer }}</h2>
    <ul>
      @for (m of moments(); track m.line) {
        <li data-guide="moment">
          <p class="line">{{ m.role }}: “{{ m.text }}”</p>
          @for (x of m.tries; track x.start) { <p>{{ x.messages[0].text }}</p> }
          <div class="buttons">
            <button type="button" (click)="again.emit(m.line)" [disabled]="waiting()" data-guide="try-again">{{ t().tryAgain }}</button>
            @if (m.tries.length > 1) { <button type="button" (click)="compare.emit(m.line)" data-guide="compare">{{ t().compare }}</button> }
          </div>
        </li>
      }
    </ul>
    <button type="button" (click)="closed.emit()" data-guide="close-moments">{{ t().close }}</button>
  `,
})
export class GuideMoments {
  readonly t = input.required<GuideText>();
  readonly moments = input.required<readonly Moment[]>();
  readonly waiting = input(false);
  readonly again = output<number>();
  readonly compare = output<number>();
  readonly closed = output<void>();
}

/**
 * A Conversation Guide (Lab only): one line, and the ways the practice went on from it. The line stands
 * once and the paths part below it, because that is what a second try is. No path is marked as better.
 */
@Component({
  selector: 'app-guide-paths',
  styles: `
    :host { display: block; margin: 0 0 1.25rem; scroll-margin-top: 5.5rem; }
    .who { font-size: 0.85rem; color: var(--muted); }
    p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .line { max-width: 26rem; margin: 0 auto; border: 2px solid var(--accent); border-radius: 10px; padding: 0.6rem 0.9rem; }
    .stem { width: 2px; height: 1.1rem; margin: 0 auto; background: var(--accent); }
    .paths { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
    .path { position: relative; padding: 1.4rem 0.75rem 0; }
    /* The branch: from the middle of the first path to the middle of the last, then down into each. */
    .path::before { content: ''; position: absolute; top: 0; left: 0; right: 0; border-top: 2px solid var(--accent); }
    .path:first-child::before { left: 50%; }
    .path:last-child::before { right: 50%; }
    .path::after { content: ''; position: absolute; top: 0; left: calc(50% - 1px); width: 2px; height: 1.1rem; background: var(--accent); }
    h3 { font-size: 0.95rem; margin: 0 0 0.6rem; text-align: center; }
    .said { margin-bottom: 0.7rem; }
    .mine { border: 1px solid var(--border); border-radius: 10px; padding: 0.45rem 0.7rem; margin-left: 1.25rem; }
    .small { font-size: 0.9rem; color: var(--muted); margin: 0.75rem 0; }
    .back { display: block; margin: 0 0 0.75rem auto; }
  `,
  template: `
    <section [attr.aria-label]="t().compare">
      <button type="button" class="back" (click)="closed.emit()" data-guide="close-paths">{{ t().back }}</button>
      <div class="line">
        <div class="who">{{ moment().role }}</div>
        <p>{{ moment().text }}</p>
      </div>
      <div class="stem"></div>
      <div class="paths">
        @for (x of moment().tries; track x.start) {
          <div class="path" data-guide="path">
            <h3>{{ t().nth($index + 1) }}</h3>
            @for (m of x.messages; track $index) {
              <div class="said" [class.mine]="m.who === 'person'">
                <div class="who">{{ m.who === 'person' ? t().you : m.playing }}</div>
                <p>{{ m.text }}</p>
              </div>
            }
            <button type="button" (click)="keep.emit(x)" data-guide="keep-sentence">{{ t().keepMine }}</button>
          </div>
        }
      </div>
      <p class="small">{{ t().onlyPlayed }}</p>
    </section>
  `,
})
export class GuidePaths {
  readonly t = input.required<GuideText>();
  readonly moment = input.required<Moment>();
  /** The person wants to keep the answer this try began with: it becomes a note to look over, not a saved one. */
  readonly keep = output<Try>();
  readonly closed = output<void>();
}
