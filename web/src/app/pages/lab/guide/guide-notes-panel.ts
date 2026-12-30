import { Component, computed, input, output } from '@angular/core';

import type { NoteKind } from './guide';
import { NOTE_KINDS } from './guide';
import type { GuideNotes, SavedNote } from './guide-notes';
import type { GuideText, PageLanguage } from './guide-text';

/** A note being written: a new one, a suggestion, or a saved one being changed (`id`). */
export interface Draft {
  id?: string;
  text: string;
  kind: NoteKind;
}

/**
 * A Conversation Guide (Lab only): the notes beside the conversation. The person writes a note, or
 * accepts a suggestion after changing it as they like; nothing is saved any other way.
 */
@Component({
  selector: 'app-guide-notes-panel',
  styles: `
    h2 { font-size: 1.05rem; margin: 0 0 0.4rem; }
    p { margin: 0 0 0.6rem; font-size: 0.95rem; }
    .small { font-size: 0.85rem; color: var(--muted); }
    ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
    li { border-top: 1px solid var(--border); padding: 0.5rem 0; }
    .text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.4rem 0 0.75rem; }
    textarea { width: 100%; font: inherit; padding: 0.4rem; field-sizing: content; min-height: 4rem; }
    fieldset { border: 0; margin: 0.3rem 0 0; padding: 0; font-size: 0.9rem; }
    fieldset label { display: block; }
    legend, label.name { font-size: 0.85rem; color: var(--muted); padding: 0; }
  `,
  template: `
    <h2>{{ t().notes }}</h2>
    @if (notes().on()) {
      <p>{{ t().notesOn }} {{ t().notesWhere }}</p>
      <div class="buttons"><button type="button" (click)="notes().turn(false)" data-guide="notes-off">{{ t().turnOff }}</button></div>
    } @else {
      <p>{{ t().notesOff }}</p>
      @if (suggestions().length) {
        <p role="status">{{ t().turnOnToSave }}</p>
        <ul data-guide="to-save">@for (s of suggestions(); track s) { <li class="text">{{ s.text }}</li> }</ul>
      }
      <div class="buttons"><button type="button" (click)="notes().turn(true)" data-guide="notes-on">{{ t().turnOn }}</button></div>
      @if (notes().saved().length) { <p>{{ t().notesOffKept }}</p> }
    }
    @if (notes().failed()) { <p role="status">{{ t().notKept }}</p> }

    @if (notes().on()) {
      @if (suggesting()) { <p role="status">{{ t().suggesting }}</p> }
      @if (message()) { <p role="status" data-guide="suggest-message">{{ message() }}</p> }
      @if (suggestions().length) {
        <p role="status">{{ t().suggested }}</p>
        <ul data-guide="suggestions">
          @for (s of suggestions(); track s) {
            <li>
              <label class="name" [attr.for]="'guide-suggestion-' + $index">{{ t().note }}</label>
              <textarea [id]="'guide-suggestion-' + $index" [value]="s.text" (input)="s.text = $any($event.target).value"></textarea>
              <fieldset>
                <legend>{{ t().kind }}</legend>
                @for (k of kinds; track k) {
                  <label><input type="radio" [name]="'guide-suggestion-kind-' + $index" [checked]="s.kind === k" (change)="s.kind = k" /> {{ t()[k] }}</label>
                }
              </fieldset>
              <div class="buttons">
                <button type="button" (click)="accept(s)" data-guide="accept">{{ t().save }}</button>
                <button type="button" (click)="dropped.emit(s)" data-guide="leave-out">{{ t().leaveOut }}</button>
              </div>
            </li>
          }
        </ul>
      }
      @if (draft(); as d) {
        @if (!d.id) {
          <label class="name" for="guide-note">{{ t().note }}</label>
          <textarea id="guide-note" [value]="d.text" (input)="d.text = $any($event.target).value" data-guide="note-text"></textarea>
          <fieldset>
            <legend>{{ t().kind }}</legend>
            @for (k of kinds; track k) {
              <label><input type="radio" name="guide-note-kind" [checked]="d.kind === k" (change)="d.kind = k" /> {{ t()[k] }}</label>
            }
          </fieldset>
          <div class="buttons">
            <button type="button" (click)="keep(d)" data-guide="note-save">{{ t().save }}</button>
            <button type="button" (click)="draft.set(null)">{{ t().cancel }}</button>
          </div>
        }
      } @else {
        <div class="buttons">
          <button type="button" (click)="draft.set({ text: '', kind: 'said' })" data-guide="note-write">{{ t().write }}</button>
          @if (canSuggest()) { <button type="button" (click)="suggest.emit()" [disabled]="suggesting()" data-guide="note-suggest">{{ t().suggest }}</button> }
        </div>
      }
    }

    @if (notes().saved().length) {
      <ul data-guide="saved">
        @for (n of newest(); track n.id) {
          <li>
            @if (draft()?.id === n.id) {
              <label class="name" [attr.for]="'guide-edit-' + n.id">{{ t().note }}</label>
              <textarea [id]="'guide-edit-' + n.id" [value]="draft()!.text" (input)="draft()!.text = $any($event.target).value" data-guide="edit-text"></textarea>
              <fieldset>
                <legend>{{ t().kind }}</legend>
                @for (k of kinds; track k) {
                  <label><input type="radio" name="guide-edit-kind" [checked]="draft()!.kind === k" (change)="draft()!.kind = k" /> {{ t()[k] }}</label>
                }
              </fieldset>
              <div class="buttons">
                <button type="button" (click)="keep(draft()!)" data-guide="edit-save">{{ t().save }}</button>
                <button type="button" (click)="draft.set(null)">{{ t().cancel }}</button>
              </div>
            } @else {
              <div class="small">{{ day(n.date) }} · {{ t()[n.kind] }}</div>
              <p class="text">{{ n.text }}</p>
              <div class="buttons">
                <button type="button" (click)="draft.set({ id: n.id, text: n.text, kind: n.kind })" data-guide="note-edit">{{ t().change }}</button>
                <button type="button" (click)="notes().remove(n.id)" data-guide="note-delete">{{ t().remove }}</button>
              </div>
            }
          </li>
        }
      </ul>
      <button type="button" (click)="removeAll()" data-guide="delete-all">{{ t().removeAll }}</button>
    } @else if (notes().on()) {
      <p class="small">{{ t().noNotes }}</p>
    }
  `,
})
export class GuideNotesPanel {
  readonly notes = input.required<GuideNotes>();
  readonly t = input.required<GuideText>();
  readonly lang = input.required<PageLanguage>();
  readonly canSuggest = input(false);
  readonly suggesting = input(false);
  readonly message = input('');
  readonly suggestions = input<readonly Draft[]>([]);
  readonly suggest = output<void>();
  /** A suggestion that was saved or left out: it leaves the list. */
  readonly dropped = output<Draft>();

  protected readonly kinds = NOTE_KINDS;
  protected get draft() {
    return this.notes().draft;
  }
  protected readonly newest = computed<readonly SavedNote[]>(() => [...this.notes().saved()].reverse());

  protected day(date: string): string {
    return new Date(`${date}T12:00:00`).toLocaleDateString(this.lang() === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  protected accept(s: Draft): void {
    if (!s.text.trim()) return;
    this.notes().save(s.text, s.kind);
    this.dropped.emit(s);
  }

  protected keep(d: Draft): void {
    if (!d.text.trim()) return;
    if (d.id) this.notes().change(d.id, d.text, d.kind);
    else this.notes().save(d.text, d.kind);
    this.draft.set(null);
  }

  protected removeAll(): void {
    if (!confirm(this.t().removeAllAsk)) return;
    this.draft.set(null);
    this.notes().removeAll();
  }
}
