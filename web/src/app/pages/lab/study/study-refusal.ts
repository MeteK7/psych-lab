import { Component, input } from '@angular/core';

import type { Refusal } from './idioms/registry';

/**
 * STUDY CODE (Visual Lab only): an idiom's refusal, shown where its figure would be (2026-11-29), so a
 * page shows that a figure is refused, and why, instead of failing to open.
 */
@Component({
  selector: 'app-study-refusal',
  // The study page's own refusal style (study-page.ts), so a refusal looks the same wherever it is shown.
  styles: `
    :host { display: block; }
    .refusal { border: 1px dashed var(--border); padding: 0.5rem 0.75rem; max-width: 960px; }
    .small { font-size: 0.85rem; }
    ul.tight { margin: 0.25rem 0; padding-left: 1.25rem; }
  `,
  template: `
    <div class="refusal" role="note" [attr.data-study-refusal]="tag()">
      <p><strong>Not drawn.</strong> No {{ refusal().idiom }} pattern can draw this case. What each pattern lacked:</p>
      <ul class="tight small">@for (x of refusal().tried; track x.pattern) { <li><code>{{ x.pattern }}</code>: {{ x.lacks.join('; ') }}</li> }</ul>
    </div>
  `,
})
export class StudyRefusal {
  readonly refusal = input.required<Refusal>();
  readonly tag = input.required<string>();
}
