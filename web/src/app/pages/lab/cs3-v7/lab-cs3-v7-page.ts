import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { Cs3LabRunner } from '../cs3-v6/cs3-lab-runner';
import { CsNotEnoughV7 } from './cs-not-enough-v7';

/**
 * Visual Lab, CS3 revised (2026-12-15): "Not enough to go on" as it is now (the live component, v5,
 * unchanged) and revised (v7, six steps). English only. Nothing is saved or sent. Development build only.
 */
@Component({
  selector: 'app-lab-cs3-v7-page',
  imports: [Cs3LabRunner, CsNotEnoughV7, RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    .controls { display: flex; gap: 0.5rem; align-items: center; margin: 0.75rem 0 1.25rem; }
    .controls .label { font-size: 0.9rem; color: var(--muted); }
    .controls button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .run { border-top: 1px solid var(--border); padding-top: 1.25rem; }
  `,
  template: `
    @if (env.showsDevelopment()) {
      <p class="lead">Lab: CS3 as it is now, and revised. Nothing here is saved or sent, not even that you did it. <a routerLink="/lab">Back to the Visual Lab</a></p>
      <div class="controls" role="group" aria-label="Version">
        <span class="label">Version</span>
        <button type="button" [attr.aria-pressed]="version() === 'current'" (click)="version.set('current')" data-v7="current">Current (v5, live)</button>
        <button type="button" [attr.aria-pressed]="version() === 'revised'" (click)="version.set('revised')" data-v7="revised">Revised (v7)</button>
      </div>
      <!-- Recreated on each switch, so every run starts afresh. -->
      <div class="run">
        @if (version() === 'current') {
          <app-cs3-lab-runner version="current" />
        } @else {
          <app-cs-not-enough-v7 />
        }
      </div>
    } @else {
      <p>This page is in the development build only.</p>
    }
  `,
})
export class LabCs3V7Page {
  protected readonly env = inject(AppEnvironment);
  protected readonly version = signal<'current' | 'revised'>('revised');
}
