import { Component, inject, input, output } from '@angular/core';

import type { OpenConversation } from './guide-visit';
import { GuideVisit } from './guide-visit';

/** Above an exercise that was opened from a conversation with the Guide: the way back, and the way out. */
@Component({
  selector: 'app-guide-return',
  styles: `
    div { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; padding: 0.5rem 0; margin-bottom: 1rem; border-bottom: 1px solid var(--border); }
    .exit { margin-left: auto; }
  `,
  template: `
    <div [attr.lang]="conversation().lang" data-guide="return">
      <span>{{ conversation().t.stillOpen }}</span>
      <button type="button" (click)="back.emit()" data-guide="back">{{ conversation().t.back }}</button>
      <button type="button" class="exit" (click)="visit.leaveQuickly()" data-guide="exit">{{ conversation().t.exit }}</button>
    </div>
  `,
  host: { '(window:beforeunload)': 'beforeUnload($event)' },
})
export class GuideReturn {
  protected readonly visit = inject(GuideVisit);
  readonly conversation = input.required<OpenConversation>();
  readonly back = output<void>();

  /** Reloading would lose the conversation. Leaving quickly has dropped it already, so that never asks. */
  protected beforeUnload(e: BeforeUnloadEvent): void {
    if (this.visit.open()?.flow.started()) e.preventDefault();
  }
}
