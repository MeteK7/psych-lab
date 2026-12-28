import { Component, ElementRef, computed, inject, input, output } from '@angular/core';

import { GuideLine } from './guide-line';
import type { GuideTalk } from './guide-talk';
import type { GuideText } from './guide-text';

/**
 * A Conversation Guide (Lab only): what's under the words in a spoken conversation. The line and one
 * sentence say whose turn it is, and only what can be done now has a button. Pausing is always the last one.
 */
@Component({
  selector: 'app-guide-talk-bar',
  imports: [GuideLine],
  host: { role: 'group', tabindex: '-1', '[attr.aria-label]': 't().talk' },
  styles: `
    :host { display: block; text-align: center; }
    :host:focus { outline: none; }
    p { margin: 0.25rem auto 0.75rem; max-width: 36rem; min-height: 1.5rem; }
    .note { min-height: 0; margin-bottom: 0; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.6rem; min-height: 2.4rem; }
    .begin { font-size: 1.1rem; padding: 0.6rem 1.6rem; border-radius: 999px; }
  `,
  template: `
    <app-guide-line [levels]="talk().levels()" [who]="who()" [left]="talk().confirming()" />
    @if (note(); as n) { <p class="note" role="status" data-guide="talk-note">{{ n }}</p> }
    <p role="status" [class.muted]="!talk().unclear()" data-guide="talk-hint">{{ hint() }}</p>
    <div class="actions">
      @if (decides()) {
        <button type="button" [class.primary]="talk().view() === 'held'" [disabled]="waiting()" (click)="send.emit()" data-guide="send-words">{{ t().send }}</button>
        <button type="button" (click)="edit.emit()" data-guide="edit">{{ t().correct }}</button>
        <button type="button" (click)="talk().discard()" data-guide="discard">{{ t().discard }}</button>
        @if (talk().held() === 'echo' && talk().mic() === 'on') { <button type="button" (click)="talk().goOn()" data-guide="go-on">{{ t().goOnReading }}</button> }
      }
      @switch (talk().view()) {
        @case ('start') { <button type="button" class="primary begin" [disabled]="!ready()" (click)="start()" data-guide="start-talking">{{ t().startTalking }}</button> }
        @case ('asking') { <button type="button" (click)="talk().suspend('paused')" data-guide="pause">{{ t().cancel }}</button> }
        @case ('editing') {
          <button type="button" class="primary" [disabled]="!hasWords() || waiting()" (click)="send.emit(); goOn()" data-guide="send-words">{{ t().send }}</button>
          <button type="button" (click)="talk().discard(); goOn()" data-guide="discard">{{ t().discard }}</button>
        }
        @default {
          @if (talk().view() === 'speaking') { <button type="button" (click)="talk().interrupt()" data-guide="interrupt">{{ t().interrupt }}</button> }
          @if (talk().mic() === 'on') {
            <button type="button" (click)="talk().suspend('paused')" data-guide="pause">{{ t().pause }}</button>
          } @else {
            <button type="button" [class.primary]="talk().off() !== 'look'" (click)="start()" data-guide="continue">{{ t().goOn }}</button>
          }
        }
      }
    </div>
  `,
})
export class GuideTalkBar {
  readonly talk = input.required<GuideTalk>();
  readonly t = input.required<GuideText>();
  readonly ready = input.required<boolean>();
  readonly hasWords = input.required<boolean>();
  readonly waiting = input.required<boolean>();
  readonly send = output<void>();
  readonly edit = output<void>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly who = computed(() => (this.talk().view() === 'speaking' ? 'guide' : this.talk().mic() === 'on' && !this.waiting() ? 'person' : null));
  /** Words on screen that can be sent, corrected or discarded now. */
  protected readonly decides = computed(() => this.hasWords() && !this.talk().writing() && ['start', 'confirm', 'held', 'waiting', 'off'].includes(this.talk().view()));
  protected readonly note = computed(() => {
    const held = this.hasWords() ? this.talk().held() : null;
    return held === 'echo' ? this.t().maybeEcho : held === 'aside' ? this.t().saidMeanwhile : '';
  });
  protected readonly hint = computed(() => {
    const [t, talk] = [this.t(), this.talk()];
    switch (talk.view()) {
      case 'start':
        return this.ready() ? t.micStaysOn : t.gettingReady;
      case 'asking':
        return t.allowMic;
      case 'listening':
        return talk.unclear() ? t.unclearWords : t.takeYourTime;
      case 'writing':
        return t.writingWords;
      case 'confirm':
        return t.willBeSent;
      case 'held':
        return t.whenReady;
      case 'waiting':
        return t.waiting;
      case 'speaking':
        return talk.talkOver() ? t.toInterrupt : t.toInterruptKey;
      case 'editing':
        return t.whileEditing;
      case 'off': {
        const why = talk.off();
        return why === 'refused' || why === 'noMic' ? t.voiceTrouble[why] : why === 'failed' ? t.talkFailed : why === 'quiet' ? t.quietOff : why === 'look' ? t.lookOff : t.paused;
      }
    }
  });

  /** The button that was pressed goes away, so the keyboard stays here: the space bar can interrupt. */
  protected start(): void {
    void this.talk().start();
    this.host.nativeElement.focus({ preventScroll: true });
  }

  protected goOn(): void {
    this.talk().edited();
    this.host.nativeElement.focus({ preventScroll: true });
  }
}
