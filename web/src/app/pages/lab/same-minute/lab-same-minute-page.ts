import type { ElementRef, OnDestroy } from '@angular/core';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';

import { AppEnvironment } from '../../../shared/app-environment';
import type { Line, Seat } from './same-minute-sound';
import { TableSound } from './same-minute-sound';
import { SameMinuteTable } from './same-minute-table';
import type { TableLanguage } from './same-minute-text';
import { TEXT } from './same-minute-text';

type Phase = 'door' | 'first' | 'between' | 'second' | 'after';

/**
 * Visual Lab, The same minute, twice (2026-12-26; docs/conversation-guide-experiences.md): one minute at
 * a dinner table, heard twice from one recording. What someone listens for is theirs: the page doesn't
 * ask, record or say what there was to hear. Separate from the Conversation Guide. Development build only.
 */
@Component({
  selector: 'app-lab-same-minute-page',
  imports: [SameMinuteTable],
  styles: `
    .door { max-width: 40rem; }
    .door p { margin: 0 0 1rem; }
    .door .scene { font-size: 1.2rem; }
    .lang, .check { display: flex; flex-wrap: wrap; gap: 0.5rem 0.75rem; align-items: center; margin: 0 0 1.25rem; }
    button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .small { font-size: 0.9rem; color: var(--muted); }
    .sit { font-size: 1.1rem; padding: 0.6rem 1.6rem; margin-bottom: 1.25rem; }

    dialog { width: 100vw; height: 100vh; max-width: none; max-height: none; border: 0; padding: 0; margin: 0; overflow: hidden; background: #0b0807; color: #f1e4d3; }
    dialog button { background: #1d1512; color: #f1e4d3; border-color: #6d5747; }
    dialog button:hover:not(:disabled), dialog button[aria-pressed='true'] { border-color: #ffd9a0; }
    dialog :focus-visible { outline-color: #ffd9a0; }
    app-same-minute-table { position: absolute; inset: 0; opacity: 0.45; transition: opacity 2.5s; }
    .between app-same-minute-table { opacity: 0.12; }
    .after app-same-minute-table { opacity: 1; }
    .leave { position: absolute; top: 1rem; right: 1rem; }
    .say { position: absolute; left: 50%; transform: translateX(-50%); width: min(44rem, calc(100vw - 3rem)); text-align: center; outline: none; }
    .say p { margin: 0 0 1rem; font-size: 1.35rem; }
    .between .say { top: 32%; }
    .after .say { top: 3.75rem; }
    .after .say p { font-size: 1.05rem; margin-bottom: 0.4rem; text-shadow: 0 1px 6px #000; }
    .say.beside { left: 1rem; transform: none; width: calc(100vw - min(24rem, 100vw - 2rem) - 3rem); }
    .controls { position: absolute; left: 50%; bottom: 1rem; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 0.75rem; align-items: center; width: min(48rem, calc(100vw - 3rem)); }
    .controls input { flex: 1 1 12rem; accent-color: #ffb45e; }
    .words { position: absolute; top: 4rem; right: 1rem; bottom: 5rem; width: min(24rem, calc(100vw - 2rem)); overflow-y: auto; margin: 0; padding: 0.5rem; list-style: none; background: #120d0bf2; border: 1px solid #6d5747; border-radius: 8px; }
    .words button { display: block; width: 100%; text-align: left; border: 0; background: none; }
    .words button:hover { background: #2a1e19; }
    .words span { display: block; font-size: 0.8rem; color: #c9b39d; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
  template: `
    <h1 [attr.lang]="lang()">{{ t().title }}</h1>
    @if (env.showsDevelopment()) {
      <div class="door" [attr.lang]="lang()">
        <div class="lang" role="group" [attr.aria-label]="t().language">
          <button type="button" [attr.aria-pressed]="lang() === 'en'" (click)="speak('en')" lang="en">English</button>
          <button type="button" [attr.aria-pressed]="lang() === 'tr'" (click)="speak('tr')" lang="tr">Türkçe</button>
        </div>
        <p class="scene">{{ t().scene }}</p>
        <p>{{ t().listen }}</p>
        <p>{{ t().headphones }}</p>
        <div class="check"><button type="button" (click)="sound.check()" data-table="check">{{ t().check }}</button><span class="small">{{ t().checkHint }}</span></div>
        <button type="button" class="primary sit" [disabled]="ready() !== 'yes'" (click)="sit()" data-table="sit">{{ ready() === 'no' ? t().preparing : t().sit }}</button>
        @if (ready() === 'failed') { <p role="alert" data-table="failed">{{ t().failed }}</p> }
        <p class="small">{{ t().voices }}</p>
        <p class="small" data-table="skip">{{ t().skip }}</p>
      </div>

      <dialog #room [attr.lang]="lang()" [attr.aria-label]="t().title" (cancel)="$event.preventDefault(); leave()">
        @if (phase() !== 'door') {
          <div [class]="phase()" data-table="room">
            <app-same-minute-table [t]="t()" [choosing]="phase() === 'after'" [near]="near()" (chosen)="sitCloser($event)" />
            @switch (phase()) {
              @case ('between') {
                <div class="say" #say tabindex="-1" data-table="between">
                  <p>{{ t().same }}</p>
                  <p>{{ t().other }}</p>
                  <button type="button" class="again" (click)="listen('second')" data-table="again">{{ t().again }}</button>
                </div>
              }
              @case ('after') {
                <div class="say" [class.beside]="words()" #say tabindex="-1" data-table="after">
                  <p>{{ t().after }}</p>
                  <p>{{ t().closer }}</p>
                </div>
                @if (words()) {
                  <ol class="words" data-table="lines">
                    @for (line of sound.lines; track $index) {
                      <li><button type="button" (click)="hear(line)"><span>{{ t().seats[line.seat] }}</span>{{ line.text }}</button></li>
                    }
                  </ol>
                }
                <div class="controls">
                  @if (playing()) {
                    <button type="button" [attr.aria-pressed]="near() === null" (click)="sitCloser(null)" data-table="everyone">{{ t().everyone }}</button>
                    <input type="range" min="0" [max]="sound.seconds" step="0.5" [value]="at()" (input)="sitCloser(near(), +$any($event.target).value)" [attr.aria-label]="t().where" data-table="where" />
                  }
                  <button type="button" [attr.aria-expanded]="words()" (click)="words.set(!words())" data-table="words">{{ t().words }}</button>
                </div>
              }
              @default { <p class="hidden" role="status">{{ t().listening }}</p> }
            }
            <button type="button" class="leave" (click)="leave()" data-table="leave">{{ t().leave }}</button>
          </div>
        }
      </dialog>
    }
  `,
})
export class LabSameMinutePage implements OnDestroy {
  protected readonly env = inject(AppEnvironment);
  protected readonly sound = inject(TableSound);
  protected readonly lang = signal<TableLanguage>('en');
  protected readonly t = computed(() => TEXT[this.lang()]);
  protected readonly ready = signal<'no' | 'yes' | 'failed'>('no');
  protected readonly phase = signal<Phase>('door');
  protected readonly near = signal<Seat | null>(null);
  protected readonly playing = signal(false);
  protected readonly at = signal(0);
  protected readonly words = signal(false);
  private readonly room = viewChild<ElementRef<HTMLDialogElement>>('room');
  private readonly say = viewChild<ElementRef<HTMLElement>>('say');
  private clock?: ReturnType<typeof setInterval>;

  constructor() {
    effect(() => {
      if (this.env.showsDevelopment()) untracked(() => void this.prepare());
    });
  }

  protected speak(lang: TableLanguage): void {
    if (lang === this.lang()) return;
    this.lang.set(lang);
    void this.prepare();
  }

  private async prepare(): Promise<void> {
    const lang = this.lang();
    this.ready.set('no');
    const done = await this.sound.prepare(lang).then(() => 'yes' as const, () => 'failed' as const);
    if (lang === this.lang()) this.ready.set(done);
  }

  protected sit(): void {
    this.room()?.nativeElement.showModal?.();
    document.documentElement.style.overflow = 'hidden'; // no page scrollbar in the dark room
    void this.listen('first');
  }

  /** Both times the same call: nothing about the sound depends on which time it is. */
  protected async listen(time: 'first' | 'second'): Promise<void> {
    this.phase.set(time);
    if (!(await this.sound.playMinute())) return;
    this.phase.set(time === 'first' ? 'between' : 'after');
    setTimeout(() => this.say()?.nativeElement.focus());
  }

  protected sitCloser(who: Seat | null, at?: number): void {
    this.near.set(who);
    this.sound.sitCloser(who, at);
    this.playing.set(true);
    this.at.set(this.sound.position());
    this.clock ??= setInterval(() => this.at.set(this.sound.position()), 250);
  }

  protected hear(line: Line): void {
    this.sitCloser(line.seat, Math.max(0, line.at - 0.4));
  }

  protected leave(): void {
    this.sound.stop();
    clearInterval(this.clock);
    this.clock = undefined;
    this.phase.set('door');
    this.near.set(null);
    this.playing.set(false);
    this.words.set(false);
    this.room()?.nativeElement.close?.();
    document.documentElement.style.overflow = '';
  }

  ngOnDestroy(): void {
    this.leave();
  }
}
