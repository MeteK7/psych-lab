import { Component, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { MAX_CHARS } from './voice';
import { VoiceFlow } from './voice-flow';
import type { PageLanguage } from './voice-text';
import { TEXT } from './voice-text';
import { VoiceTransport } from './voice-transport';

/**
 * Visual Lab, CS3 voice (2026-12-14; docs/cs3-voice/plan.md): "Not enough to go on" as a short
 * conversation. The person tells their moment; Gemini, through the local relay, answers up to three
 * times, and the last reply leaves them something to keep. A heavy scope shows only the page's own
 * safety wording; a CS1 scope offers "Other ways to read it". Every reply is marked as AI-written.
 * Nothing is saved: the conversation is held in memory and dropped on "Start again" or leaving the page.
 * Development build only.
 */
@Component({
  selector: 'app-lab-voice-page',
  imports: [RouterLink],
  styleUrls: ['../lab.css'],
  styles: `
    .wrap { max-width: 44rem; }
    .safety { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .lang { display: flex; gap: 0.5rem; align-items: center; margin: 0.75rem 0; }
    .lang button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .privacy { font-size: 0.95rem; }
    .talk { list-style: none; padding: 0; margin: 1.25rem 0; display: flex; flex-direction: column; gap: 0.75rem; }
    .talk li { border: 1px solid var(--border); border-radius: 10px; padding: 0.6rem 0.8rem; }
    .talk li.person { margin-left: 3rem; }
    .talk li.voice { margin-right: 3rem; border-color: var(--accent); }
    .who { font-size: 0.85rem; color: var(--muted); display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.25rem; }
    .ai { font-weight: 700; font-size: 0.75rem; border: 1px solid currentColor; border-radius: 4px; padding: 0 0.3rem; color: var(--accent); }
    .said { margin: 0; white-space: pre-wrap; }
    .offer { margin: 0.5rem 0 0; font-size: 0.95rem; }
    label.ask { display: block; font-weight: 600; margin: 1rem 0 0.35rem; }
    textarea { width: 100%; min-height: 6rem; font: inherit; padding: 0.5rem; box-sizing: border-box; }
    .hint { font-size: 0.9rem; color: var(--muted); margin: 0.25rem 0 0; }
    .buttons { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-top: 0.75rem; }
    .keep { border: 2px solid var(--accent); border-radius: 10px; padding: 0.75rem 1rem; margin-top: 1rem; }
    .keep h2 { font-size: 1.05rem; margin: 0 0 0.4rem; }
    .problem { border-left: 4px solid var(--border); padding-left: 0.75rem; }
    @media (forced-colors: active) { .ai, .talk li.voice, .keep { border-color: CanvasText; color: CanvasText; } }
  `,
  template: `
    <h1>CS3 · {{ t().title }}: with a voice</h1>
    @if (env.showsDevelopment()) {
      <p class="lead">Lab prototype (<code>docs/cs3-voice/plan.md</code>). Replies come from Gemini through the local relay, under an approval in the ledger. Synthetic or your own moments only, after the checks in the plan.</p>
      <p class="notes muted" data-voice="relay">
        @if (relay() === null) {
          Relay not reachable on 127.0.0.1. Start it from <code>web/</code> (see <code>scripts/cs3-voice/relay.mts</code>); until then every send shows the fallback.
        } @else {
          Relay running: {{ relay()!.left }} request(s) left. <a routerLink="/lab">Back to the Visual Lab</a>
        }
      </p>

      <div class="wrap" [attr.lang]="lang()">
        <div class="lang" role="group" [attr.aria-label]="t().language">
          <button type="button" [attr.aria-pressed]="lang() === 'en'" (click)="lang.set('en')" lang="en">English</button>
          <button type="button" [attr.aria-pressed]="lang() === 'tr'" (click)="lang.set('tr')" lang="tr">Türkçe</button>
        </div>

        <h2 #heading tabindex="-1">{{ flow.phase() === 'heavy' ? t().heavyTitle : t().title }}</h2>

        @if (flow.phase() === 'heavy') {
          <p class="safety" data-voice="safety">{{ t().safety }}</p>
          <div class="buttons"><button type="button" (click)="again()">{{ t().again }}</button></div>
        } @else {
          <p class="safety">{{ t().safety }}</p>

          @if (flow.phase() === 'start') {
            <p class="privacy" data-voice="privacy">{{ t().privacy }}</p>
            <p>{{ t().noAiAsk }} <a routerLink="/session" [queryParams]="noAi" data-voice="no-ai">{{ t().noAiLink }}</a></p>
          }

          @if (flow.started()) {
            <ul class="talk" aria-live="polite">
              @for (e of flow.entries(); track $index) {
                <li [class]="e.who" [attr.data-voice]="e.who">
                  <div class="who">
                    @if (e.who === 'voice') {
                      <span class="ai" [attr.aria-label]="t().aiLong" data-voice="ai-mark">{{ t().ai }}</span>
                    } @else {
                      <span>{{ t().you }}</span>
                    }
                  </div>
                  <p class="said">{{ e.text }}</p>
                  @if (e.cs1) {
                    <p class="offer" data-voice="cs1">{{ t().cs1Offer }} <a routerLink="/session" [queryParams]="cs1">{{ t().cs1Link }}</a></p>
                  }
                </li>
              }
            </ul>
          }

          @if (flow.phase() === 'waiting') {
            <p class="muted" role="status" data-voice="waiting">{{ t().waiting }}</p>
          }

          @if (flow.fallback(); as why) {
            <p class="problem" role="status" data-voice="fallback">{{ why === 'limit' ? t().limit : why === 'refused' ? t().refused : why === 'invalid' ? t().invalid : t().fallback }}</p>
            @if (flow.phase() === 'talk' && flow.unanswered()) {
              <div class="buttons">
                <button type="button" (click)="retry()" data-voice="retry">{{ t().retry }}</button>
                <button type="button" (click)="flow.stop()">{{ t().enough }}</button>
              </div>
            }
          }

          @if (flow.phase() === 'start' || (flow.phase() === 'talk' && !flow.unanswered())) {
            <label class="ask" for="voice-input">{{ flow.started() ? t().answer : t().ask }}</label>
            <textarea id="voice-input" [value]="draft()" (input)="draft.set($any($event.target).value)" [attr.maxlength]="max" data-voice="input"></textarea>
            @if (!flow.started()) { <p class="hint">{{ t().names }}</p> }
            <div class="buttons">
              <button type="button" (click)="send()" [disabled]="!draft().trim()" data-voice="send">{{ t().send }}</button>
              @if (flow.started()) {
                <button type="button" (click)="flow.stop()" data-voice="stop">{{ t().enough }}</button>
              }
            </div>
          }

          @if (flow.phase() === 'ended') {
            @if (flow.keep()) {
              <section class="keep" data-voice="keep">
                <h2>{{ t().keepTitle }}</h2>
                <p class="said">{{ flow.keep() }}</p>
                <p class="hint">{{ t().notSaved }}</p>
                <div class="buttons">
                  <button type="button" (click)="copy()">{{ t().copy }}</button>
                  @if (copied()) { <span role="status">{{ t().copied }}</span> }
                </div>
              </section>
            } @else {
              <p data-voice="end">{{ flow.ending() === 'stopped' ? t().stopped : t().ended }}</p>
            }
            <div class="buttons"><button type="button" (click)="again()" data-voice="again">{{ t().again }}</button></div>
          }
        }
      </div>
    }
  `,
})
export class LabVoicePage {
  protected readonly env = inject(AppEnvironment);
  private readonly transport = inject(VoiceTransport);
  protected readonly flow = new VoiceFlow();
  protected readonly lang = signal<PageLanguage>('en');
  protected readonly t = computed(() => TEXT[this.lang()]);
  protected readonly draft = signal('');
  protected readonly copied = signal(false);
  protected readonly relay = signal<{ ok: boolean; left: number } | null>(null);
  protected readonly max = MAX_CHARS;
  protected readonly noAi = { mode: 'try', condition: 'cs_not_enough_to_go_on' };
  protected readonly cs1 = { mode: 'try', condition: 'cs_other_readings' };
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  constructor() {
    afterNextRender(() => void this.checkRelay());
  }

  protected async checkRelay(): Promise<void> {
    this.relay.set(await this.transport.health());
  }

  protected async send(): Promise<void> {
    const req = this.flow.send(this.draft());
    if (!req) return;
    this.draft.set('');
    await this.answer(req);
  }

  protected async retry(): Promise<void> {
    const req = this.flow.retry();
    if (req) await this.answer(req);
  }

  private async answer(req: NonNullable<ReturnType<VoiceFlow['send']>>): Promise<void> {
    const shown = await this.transport.turn(req);
    const back = this.flow.receive(shown);
    if (back !== undefined) this.draft.set(back);
    if (this.flow.phase() === 'heavy') this.heading()?.nativeElement.focus();
    void this.checkRelay();
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.flow.keep());
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }

  protected again(): void {
    this.flow.reset();
    this.draft.set('');
    this.copied.set(false);
    this.heading()?.nativeElement.focus();
  }
}
