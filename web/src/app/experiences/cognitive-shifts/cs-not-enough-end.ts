import { Component, computed, inject, signal } from '@angular/core';

import { CS_NOT_ENOUGH } from '../../../content';
import { note, whatTheyDid } from './cs-not-enough-rules';
import { CsStore } from './cs-store';

/**
 * CS3's end page, on the session page's finish screen: what this person did here, their note, and four
 * questions for the next time. It is put together from the answers in CsStore and goes with them: nothing
 * of it is saved or sent.
 */
@Component({
  selector: 'app-cs-not-enough-end',
  template: `
    <section aria-labelledby="cs3-did">
      <h3 id="cs3-did">{{ c.did_label }}</h3>
      <p data-cs3="did">{{ did() }}</p>
    </section>
    <section class="card" aria-labelledby="cs3-note">
      <h3 id="cs3-note">{{ c.note_label }}</h3>
      <dl>
        @for (line of lines(); track line.label) {
          <dt>{{ line.label }}</dt>
          <dd>{{ line.text }}</dd>
        }
      </dl>
      <p class="copy">
        <button type="button" (click)="copy()">{{ c.copy }}</button>
        <span class="muted">{{ c.not_saved }}</span>
        <span role="status">{{ copied() }}</span>
      </p>
    </section>
    <section aria-labelledby="cs3-questions">
      <h3 id="cs3-questions">{{ c.questions_label }}</h3>
      <ol>
        @for (question of c.questions; track question) {
          <li>{{ question }}</li>
        }
      </ol>
    </section>
  `,
  styles: `
    :host { display: block; max-width: 46rem; }
    h3 { font-size: 1rem; margin: 0 0 0.5rem; }
    .card { margin: 0 0 1.25rem; padding: 0.75rem 0.875rem; border: 1px solid var(--border); border-radius: 8px;
            background: color-mix(in srgb, var(--text) 4%, transparent); }
    dl { margin: 0; }
    dt { font-weight: 600; font-size: 0.95rem; }
    dd { margin: 0 0 0.6rem; white-space: pre-line; overflow-wrap: anywhere; }
    .copy { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; margin: 0.75rem 0 0; }
  `,
})
export class CsNotEnoughEnd {
  protected readonly c = CS_NOT_ENOUGH.end;
  private readonly answers = inject(CsStore).cs3;
  protected readonly did = computed(() => whatTheyDid(this.answers()).join(' '));
  protected readonly lines = computed(() => note(this.answers()));
  protected readonly copied = signal('');

  /** Goes to the clipboard only when the person asks, and is never sent anywhere. */
  protected async copy(): Promise<void> {
    const lines = this.lines().map((line) => `${line.label}: ${line.text}`);
    const questions = this.c.questions.map((q, i) => `${i + 1}. ${q}`);
    try {
      await navigator.clipboard.writeText([...lines, '', this.c.questions_label, ...questions].join('\n'));
      this.copied.set(this.c.copied);
    } catch {
      this.copied.set(this.c.copy_failed);
    }
  }
}
