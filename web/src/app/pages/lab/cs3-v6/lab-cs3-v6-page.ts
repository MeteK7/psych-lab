import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { Cs3LabRunner } from './cs3-lab-runner';
import { Cs3V6Language } from './v6-content';

/**
 * Visual Lab, CS3 v6 (2026-12-15; docs/cs3-v6-plan.md): "Not enough to go on" as it is now (the live
 * component, v5, unchanged) and improved (v6), each run through its five steps, with the improved one in
 * English or Turkish. Turkish is here only: the live app is English-only, and internationalisation is
 * later and separate. Nothing is saved or sent. Development build only.
 */
@Component({
  selector: 'app-lab-cs3-v6-page',
  imports: [Cs3LabRunner, RouterLink],
  providers: [Cs3V6Language],
  styleUrls: ['../lab.css'],
  styles: `
    .controls { display: flex; flex-wrap: wrap; gap: 0.75rem 2rem; align-items: center; margin: 0.75rem 0 1.25rem; }
    .controls [role='group'] { display: flex; gap: 0.5rem; align-items: center; }
    .controls .label { font-size: 0.9rem; color: var(--muted); }
    .controls button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .run { border-top: 1px solid var(--border); padding-top: 1.25rem; }
    .why { margin-top: 2rem; max-width: 44rem; }
    .why summary { cursor: pointer; font-weight: 600; }
    .why p { white-space: pre-line; }
  `,
  template: `
    @if (env.showsDevelopment()) {
      <p class="lead">Lab: CS3 as it is now, and improved (<code>docs/cs3-v6-plan.md</code>). Nothing here is saved or sent. <a routerLink="/lab">Back to the Visual Lab</a></p>
      <div class="controls">
        <div role="group" aria-label="Version">
          <span class="label">Version</span>
          <button type="button" [attr.aria-pressed]="version() === 'current'" (click)="version.set('current')" data-v6="current">Current (v5, live)</button>
          <button type="button" [attr.aria-pressed]="version() === 'improved'" (click)="version.set('improved')" data-v6="improved">Improved (v6)</button>
        </div>
        <div role="group" aria-label="Language">
          <span class="label">Language</span>
          <button type="button" lang="en" [attr.aria-pressed]="language.lang() === 'en'" (click)="language.lang.set('en')" data-v6="en">English</button>
          <button type="button" lang="tr" [attr.aria-pressed]="language.lang() === 'tr'" (click)="language.lang.set('tr')" data-v6="tr">Türkçe</button>
        </div>
      </div>
      @if (version() === 'current' && language.lang() === 'tr') {
        <p class="notes muted" data-v6="english-only">The current version is the live exercise, which is English only, so it runs in English.</p>
      }

      <!-- Recreated on each switch, so every run starts afresh and nothing carries over. -->
      <div class="run">
        @for (k of [key()]; track k) {
          <app-cs3-lab-runner [version]="version()" />
        }
      </div>

      @if (version() === 'improved') {
        <details class="why" [attr.lang]="language.lang()" data-v6="why">
          <summary>{{ language.content().why.label }}</summary>
          <p>{{ language.content().why.text }}</p>
          @for (line of language.content().why.moved; track line) {
            <p>{{ line }}</p>
          }
        </details>
      }
    } @else {
      <p>This page is in the development build only.</p>
    }
  `,
})
export class LabCs3V6Page {
  protected readonly env = inject(AppEnvironment);
  protected readonly language = inject(Cs3V6Language);
  protected readonly version = signal<'current' | 'improved'>('improved');
  /** One run per version and language. */
  protected readonly key = computed(() => `${this.version()}-${this.version() === 'current' ? 'en' : this.language.lang()}`);
}
