import { Component, input } from '@angular/core';

import { Composed, InteractiveFigure, Values } from '../../shared/visual';

/** Nothing in CS3's picture is moved by the person: it follows their answers on the page. */
const NONE: Values = {};

/**
 * CS3's picture, as the slot shows it (R3, 2026-12-08). The slot's figure already carries the text
 * alternative, so the drawn figure inside is hidden from assistive technology: a screen reader
 * announces the picture once, not twice. It takes no keyboard, so nothing focusable is hidden.
 */
@Component({
  selector: 'app-cs3-situation-figure',
  imports: [InteractiveFigure],
  template: `<app-vis-interactive aria-hidden="true" [composed]="composed()" [values]="none" controlledBy="native" />`,
  styles: `:host { display: block; }`,
})
export class SituationFigure {
  readonly composed = input.required<Composed>();
  protected readonly none = NONE;
}
