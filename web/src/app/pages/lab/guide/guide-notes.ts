import { computed, signal } from '@angular/core';

import type { Note, NoteKind } from './guide';
import { isNoteKind } from './guide';
import type { Draft } from './guide-notes-panel';

export interface SavedNote extends Note {
  id: string;
}

const KEY = 'guide-notes-v1';

/**
 * A Conversation Guide (Lab only): the person's notes, in this browser only (localStorage, unencrypted).
 * Off until they turn it on. Only the person saves: nothing else calls `save`. Turning notes off stops
 * them being sent, and keeps them. Every note says which of three things it is (`said`, `guess` or `plan`).
 */
export class GuideNotes {
  /** The note being written, kept while the panel is closed. Not saved until the person saves it. */
  readonly draft = signal<Draft | null>(null);
  readonly on = signal(false);
  readonly saved = signal<readonly SavedNote[]>([]);
  /** The browser refused to keep the last change. */
  readonly failed = signal(false);
  /** What goes to the Guide with each message. */
  readonly sent = computed<readonly Note[]>(() => (this.on() ? this.saved().map(({ date, kind, text }) => ({ date, kind, text })) : []));

  constructor() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { on?: unknown; notes?: unknown } | null;
      if (!v) return;
      this.on.set(v.on === true);
      const notes = Array.isArray(v.notes) ? (v.notes as Partial<SavedNote>[]) : [];
      this.saved.set(notes.filter((n): n is SavedNote => !!n && typeof n.id === 'string' && typeof n.text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(n.date ?? '') && isNoteKind(n.kind)));
    } catch {
      this.failed.set(true);
    }
  }

  turn(on: boolean): void {
    this.on.set(on);
    this.keep();
  }

  save(text: string, kind: NoteKind): void {
    const t = text.trim();
    if (!t) return;
    this.saved.update((n) => [...n, { id: crypto.randomUUID(), date: new Date().toLocaleDateString('sv-SE'), kind, text: t }]);
    this.keep();
  }

  /** A changed note keeps its date: what it tells about happened then. */
  change(id: string, text: string, kind: NoteKind): void {
    const t = text.trim();
    if (!t) return;
    this.saved.update((n) => n.map((x) => (x.id === id ? { ...x, text: t, kind } : x)));
    this.keep();
  }

  remove(id: string): void {
    this.saved.update((n) => n.filter((x) => x.id !== id));
    this.keep();
  }

  removeAll(): void {
    this.saved.set([]);
    this.keep();
  }

  private keep(): void {
    try {
      if (!this.on() && !this.saved().length) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, JSON.stringify({ on: this.on(), notes: this.saved() }));
      this.failed.set(false);
    } catch {
      this.failed.set(true);
    }
  }
}
