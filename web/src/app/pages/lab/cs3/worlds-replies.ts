import { Component } from '@angular/core';

import { ASK_LINE, REPLIES, story } from './worlds-data';

/**
 * Asking (docs/cs3-experience-proposal.md §5.3): the replies that might come, each with the possible
 * stories it could come from. They overlap, so asking gives information without settling it. Shared by
 * both directions. Which stories are "more likely" is said in words, not by style alone.
 */
@Component({
  selector: 'app-worlds-replies',
  styles: `
    :host { display: block; margin: 0.75rem 0; }
    h4 { font-size: 0.95rem; margin: 0 0 0.4rem; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { border: 1px solid var(--border); border-radius: 8px; padding: 0.45rem 0.6rem; margin-bottom: 0.4rem; }
    .reply { display: block; margin-bottom: 0.25rem; }
    .from { display: flex; flex-wrap: wrap; gap: 0.3rem; align-items: baseline; font-size: 0.88rem; }
    .chip { border-radius: 999px; padding: 0.05rem 0.5rem; border: 1px solid var(--accent); }
    .chip.possible { border-style: dashed; border-color: var(--border); }
    .muted { color: var(--muted); }
    .line { border-left: 4px solid var(--accent); padding-left: 0.75rem; margin: 0.5rem 0 0; }
  `,
  template: `
    <h4>Replies you might get</h4>
    <ul data-worlds="replies">
      @for (r of replies; track r.text) {
        <li>
          <span class="reply">{{ r.text }}</span>
          <span class="from">
            @if (r.likely.length) {
              <span class="muted">more likely if:</span>
              @for (id of r.likely; track id) { <span class="chip">{{ name(id) }}</span> }
            }
            @if (r.possible.length) {
              <span class="muted">{{ r.likely.length ? 'also possible if:' : 'possible if:' }}</span>
              @for (id of r.possible; track id) { <span class="chip possible">{{ name(id) }}</span> }
            }
          </span>
        </li>
      }
    </ul>
    <p class="line" data-worlds="ask-line">{{ line }}</p>
  `,
})
export class WorldsReplies {
  protected readonly replies = REPLIES;
  protected readonly line = ASK_LINE;
  protected name(id: string): string {
    return story(id).short;
  }
}
