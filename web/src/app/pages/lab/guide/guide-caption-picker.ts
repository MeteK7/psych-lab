import { Component, ElementRef, inject, input, model, signal, viewChild } from '@angular/core';

import type { CaptionStyle } from './guide-caption-styles';
import { CAPTION_STYLES } from './guide-caption-styles';
import type { GuideText } from './guide-text';

const KEY = 'guide-captions-v1';

/** The style chosen last, in this browser only. */
export function keptCaptions(): CaptionStyle {
  try {
    const kept = localStorage.getItem(KEY) as CaptionStyle;
    return CAPTION_STYLES.includes(kept) ? kept : 'crossing';
  } catch {
    return 'crossing';
  }
}

export function keepCaptions(style: CaptionStyle): void {
  try {
    localStorage.setItem(KEY, style);
  } catch {
    // The choice still holds until the page is closed.
  }
}

/**
 * A Conversation Guide (Lab only): how the Guide's spoken words are shown. A small button under the wave, and a list that
 * stays open while the styles are tried. Changing it doesn't touch the voice or the microphone.
 */
@Component({
  selector: 'app-guide-caption-picker',
  host: { '(document:click)': 'outside($event)', '(keydown.escape)': 'escape($event)' },
  styles: `
    :host { position: relative; }
    button { border-color: transparent !important; background: none !important; box-shadow: none !important; color: inherit; font: 400 1.05rem/1 var(--guide-serif-large); padding: 0.3rem 0.6rem; }
    button[aria-expanded='true'] { color: var(--text); text-decoration: underline 1px var(--accent); text-underline-offset: 0.45em; }
    fieldset { position: absolute; bottom: calc(100% + 0.5rem); right: 0; z-index: 3; margin: 0; padding: 0.7rem 0.5rem 0.5rem; min-width: 11.5rem; border: 1px solid var(--border); border-radius: 16px; background: #07302bf5; box-shadow: 0 10px 40px #02121199; color: #c3dfd5; text-align: left; }
    legend { float: left; width: 100%; padding: 0 0.6rem 0.35rem; font-size: 0.8rem; color: var(--muted); }
    label { clear: both; display: block; margin: 0; padding: 0.3rem 0.6rem; border-radius: 9px; font-weight: 400; white-space: nowrap; cursor: pointer; }
    label:hover { background: #a9ecd314; }
    label:has(:checked) { background: #a9ecd326; color: var(--text); }
    label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: -2px; }
    label.apart { margin-top: 0.35rem; }
    input { position: absolute; opacity: 0; pointer-events: none; }
  `,
  template: `
    <button #button type="button" [attr.aria-expanded]="open()" [attr.aria-label]="t().captions + ': ' + t().captionStyles[look()]" [title]="t().captions" (click)="toggle()" data-guide="captions">Aa</button>
    @if (open()) {
      <fieldset data-guide="caption-styles">
        <legend>{{ t().captions }}</legend>
        @for (s of styles; track s) {
          <label [class.apart]="s === 'plain'"><input type="radio" name="guide-captions" [value]="s" [checked]="s === look()" (change)="look.set(s)" />{{ t().captionStyles[s] }}</label>
        }
      </fieldset>
    }
  `,
})
export class GuideCaptionPicker {
  readonly t = input.required<GuideText>();
  readonly look = model.required<CaptionStyle>();
  protected readonly styles = CAPTION_STYLES;
  protected readonly open = signal(false);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected toggle(): void {
    this.open.update((o) => !o);
    if (this.open()) setTimeout(() => this.host.querySelector<HTMLInputElement>('input:checked')?.focus());
  }

  protected outside(e: Event): void {
    if (this.open() && !this.host.contains(e.target as Node)) this.open.set(false);
  }

  /** Closes the list only: on the page, Esc turns the microphone and the voice off. */
  protected escape(e: Event): void {
    if (!this.open()) return;
    e.stopPropagation();
    this.open.set(false);
    this.button().nativeElement.focus();
  }
}
