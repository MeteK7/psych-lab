import { Component, input, model, output } from '@angular/core';

let nextId = 0;

export interface Option {
  id: string;
  label: string;
}

/** One question with one answer from a list: native radio buttons; the option named "own" opens a text field. */
@Component({
  selector: 'app-option-list',
  template: `
    <fieldset>
      <legend>{{ legend() }}</legend>
      @if (help(); as text) {
        <p class="hint">{{ text }}</p>
      }
      @for (option of options(); track option.id) {
        <label class="option" [class.chosen]="value() === option.id">
          <input type="radio" [name]="group" [value]="option.id" [checked]="value() === option.id" (change)="value.set(option.id)" />
          <span>{{ option.label }}</span>
        </label>
      }
      @if (value() === 'own') {
        <label class="own">
          <span>{{ ownLabel() }}</span>
          <input type="text" [value]="own()" (input)="ownChange.emit($any($event.target).value)" />
        </label>
      }
    </fieldset>
  `,
  styles: `
    fieldset { border: 0; padding: 0; margin: 0 0 1rem; min-width: 0; }
    legend { font-weight: 600; margin-bottom: 0.5rem; padding: 0; }
    .hint { margin: 0 0 0.6rem; color: var(--muted); font-size: 0.95rem; }
    .option { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.6rem 0.75rem; margin-bottom: 0.5rem;
              border: 1px solid var(--border); border-radius: 8px; cursor: pointer; }
    .option.chosen { border-color: var(--accent); border-width: 2px; padding: calc(0.6rem - 1px) calc(0.75rem - 1px); }
    .option input { margin-top: 0.25rem; }
    .own { display: flex; flex-direction: column; gap: 0.25rem; max-width: 32rem; }
    .own input { padding: 0.4rem; font: inherit; }
  `,
})
export class OptionList {
  readonly legend = input.required<string>();
  readonly help = input<string>();
  readonly options = input.required<readonly Option[]>();
  readonly ownLabel = input('');
  readonly own = input('');
  readonly value = model<string | null>(null);
  readonly ownChange = output<string>();

  protected readonly group = `option-list-${nextId++}`;
}
