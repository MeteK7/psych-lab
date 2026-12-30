import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';

import type { ExerciseId } from '../../../api/types';
import { AppEnvironment } from '../../../shared/app-environment';
import { EXIT_TO, GuideVisit } from '../../../shared/guide-visit';
import type { GuideRequest, Message, Shown } from './guide';
import { GuideCaptionPicker, keepCaptions, keptCaptions } from './guide-caption-picker';
import type { CaptionStyle } from './guide-caption-styles';
import { GuideCaptions } from './guide-captions';
import { GuideExercises } from './guide-exercises';
import { GuideFlow } from './guide-flow';
import type { Sounding } from './guide-hearing';
import { MADE_UP_WORDS } from './guide-made-up';
import { GuideNotes } from './guide-notes';
import type { Draft } from './guide-notes-panel';
import { GuideNotesPanel } from './guide-notes-panel';
import { GuideTalk, serious } from './guide-talk';
import { GuideTalkBar } from './guide-talk-bar';
import type { PageLanguage } from './guide-text';
import { TEXT } from './guide-text';
import type { Relay } from './guide-transport';
import { GuideTransport } from './guide-transport';
import type { Try } from './guide-tries';
import { noDanger } from './guide-tries';
import { GuideMoments, GuidePaths } from './guide-tries-view';
import { GuideRoom } from './guide-room';
import type { ReadEnd } from './guide-voice';
import { GuideVoice, languageOfReply, mayListen, piecesOf } from './guide-voice';
import { VoiceDevice } from './guide-voice-device';
import type { Mood } from './guide-wave';

export { EXIT_TO };
/** After this long without a reply, the page points to help that doesn't depend on the AI. Half of the ordinary replies took 11 seconds. */
export const SLOW_MS = 15_000;

/**
 * Visual Lab, A Conversation Guide (2026-12-16; docs/conversation-guide-build-plan.md): one open
 * conversation, with rehearsal inside it, notes the person may keep, support they can open at any time,
 * and a way to leave quickly. The column beside the conversation holds notes, support and the platform's exercises.
 * While they talk, the Guide's words are captions (guide-captions.ts), and the whole conversation is under Write.
 * The person talks with the Guide (guide-talk.ts), or writes, and can then also speak a message and listen
 * to a reply (guide-voice.ts). Both are the same conversation, and what isn't sent yet goes along.
 * An exercise opens on its own page, and the conversation waits (shared/guide-visit.ts).
 * Replies come through the local relay, or are made up when none is running. The conversation is held in
 * memory only. Development build only.
 */
@Component({
  selector: 'app-lab-guide-page',
  imports: [GuideCaptionPicker, GuideCaptions, GuideExercises, GuideMoments, GuideNotesPanel, GuidePaths, GuideRoom, GuideTalkBar, NgTemplateOutlet],
  styles: `
    /* The conversation fills the window: the words scroll above the wave, and what can be done now stays under it. */
    .room { display: flex; flex-direction: column; height: max(calc(100dvh - 3.5rem), 38rem); }
    .bar { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 0.5rem 0.75rem; align-items: center; padding: 0.35rem 2.25rem 0; }
    h1 { margin: 0 0.75rem 0 0; font: 400 1.5rem var(--guide-serif-large); }
    .bar .help { margin-left: auto; border-color: #a9ecd3a6; }
    .bar .exit-note { flex-basis: 100%; margin: 0; text-align: right; font-size: 0.8rem; color: var(--muted); }
    .mode { display: flex; padding: 3px; border: 1px solid #a9ecd326; border-radius: 999px; background: #02121173; }
    .mode button { padding-inline: 1.1rem; border-color: transparent; background: none; box-shadow: none; color: var(--muted); }
    .mode button[aria-pressed='true'] { background: #a9ecd32e; color: var(--text); font-weight: 400; text-decoration: none; }
    button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .columns { flex: 1; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); padding: 0 2.25rem; }
    .columns.two { grid-template-columns: minmax(0, 1fr) 21rem; gap: 1.5rem; }
    .talk { display: flex; flex-direction: column; min-height: 0; width: 100%; max-width: 47.5rem; margin: 0 auto; }
    .story { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow-y: auto; padding: 0 0.5rem; scrollbar-width: thin; scrollbar-color: #a9ecd34d transparent; mask-image: linear-gradient(transparent, #000 2.5rem); }
    .story > * { flex: none; }
    .slot { height: clamp(7rem, 27vh, 15.6rem); }
    .writing .slot { height: clamp(4rem, 14vh, 7rem); }
    .start { margin: auto 0; padding-top: 1.5rem; text-align: center; }
    .start p { margin: 0 auto 0.6rem; max-width: 40rem; }
    .small { font-size: 0.9rem; color: var(--muted); }
    ol { list-style: none; padding: 2.5rem 0 0; margin: auto 0 1rem; display: flex; flex-direction: column; gap: 1.25rem; }
    ol:empty { padding: 0; margin: 0; }
    .start + ol { padding-top: 0.75rem; }
    li, .waiting, .problem, .words, .said span { scroll-margin-top: 3rem; }
    li.person { align-self: flex-end; max-width: 85%; border: 1px solid var(--border); border-radius: 18px; background: var(--glass); padding: 0.5rem 1rem; }
    li.guide { max-width: 95%; }
    .who { font-size: 0.85rem; color: #93cbb9; }
    .said { margin: 0; font-family: var(--guide-serif); font-size: 1.1rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    li.again { max-width: 95%; border-left: 2px solid var(--accent); padding-left: 0.75rem; }
    li.again p { margin: 0 0 0.4rem; font-family: var(--guide-serif); white-space: pre-wrap; overflow-wrap: anywhere; }
    .playing { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; justify-content: space-between; border: 1px solid var(--accent); border-radius: 18px; background: var(--glass); padding: 0.4rem 1rem; text-align: left; }
    .problem { border-left: 3px solid var(--accent); padding-left: 0.75rem; margin: 0 0 0.75rem; }
    .problem p { margin: 0 0 0.4rem; }
    label { display: block; font-weight: 500; margin-bottom: 0.25rem; }
    textarea { width: 100%; font: inherit; padding: 0.6rem 0.9rem; field-sizing: content; min-height: 4.5rem; max-height: 30vh; }
    .sending { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; margin-top: 0.4rem; }
    .emergency, .brought { margin: 0.5rem 0 0; }
    .listen { margin-top: 0.4rem; }
    .quiet { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.25rem 0.75rem; padding: 0.35rem 0 0.6rem; font-size: 0.9rem; color: #c3dfd5; }
    .quiet button { border-color: transparent; background: none; box-shadow: none; color: inherit; font-size: inherit; padding: 0.2rem 0.6rem; }
    .quiet button[aria-pressed='true'], .quiet button[aria-expanded='true'] { color: var(--text); font-weight: 400; text-decoration: underline 1px var(--accent); text-underline-offset: 0.45em; }
    .quiet label { display: flex; gap: 0.4rem; align-items: center; margin: 0; font-weight: 400; }
    .quiet input { accent-color: var(--accent); }
    .lang { display: flex; gap: 0.25rem; }
    .where { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin: 0 0 0.75rem; font-size: 0.9rem; }
    /* A spoken conversation: only what has to be read is written, and the captions have the rest of the space. The whole
       conversation stays there for a screen reader. */
    .talking .talk { position: relative; max-width: none; }
    .talking .story { mask-image: linear-gradient(transparent, #000 0.75rem); }
    .talking .story > *, .talking .write { width: 100%; max-width: 47.5rem; margin-inline: auto; }
    .talking .story > .stage { flex: 1 0 0; min-height: 0; max-width: 76rem; }
    .talking .story > .start { margin-block: 0; padding-top: 0.75rem; max-width: 70rem; font-size: 0.9rem; }
    .talking .start p { max-width: none; margin-bottom: 0.3rem; }
    .talking .start p:not(.small) { display: inline-block; margin-inline: 0.4rem; }
    .talking ol { position: relative; padding: 0; margin-block: 0; }
    .talking ol:has(.shown) { margin-bottom: 1rem; }
    .talking li:not(.shown), .talking li.heard .who, .talking li.heard .said { position: absolute; width: 1px; height: 1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); }
    .talking li.heard { text-align: center; }
    .words, .talking li.shown { animation: come 0.6s ease both; }
    .going { animation: come 0.4s ease reverse both; }
    @keyframes come { from { opacity: 0; } }
    .talking li.person { align-self: auto; max-width: none; border: 0; background: none; padding: 0; }
    .talking li.guide { max-width: none; }
    .talking li:not(.current) .said, .talking li.again:not(.current) p { color: var(--muted); }
    .talking .current .said, .talking .again.current p, .words .said, .words textarea { font: 400 1.75rem/1.4 var(--guide-serif-large); }
    .talking .current .said.long { font-size: 1.35rem; }
    .said span { transition: color 0.3s; }
    .talking .aloud .said span:not(.now) { color: var(--muted); }
    .talking .write { text-align: center; }
    .words { margin: 0 0 1rem; }
    .words .said { overflow-wrap: anywhere; }
    aside { min-height: 0; overflow-y: auto; padding-top: 0.75rem; }
    aside section { border: 1px solid var(--border); border-radius: 18px; background: var(--panel); padding: 1rem 1.15rem; margin-bottom: 1rem; }
    aside .support { border: 2px solid var(--accent); }
    .support h2 { font-size: 1.15rem; margin: 0 0 0.5rem; }
    .support p { margin: 0 0 0.6rem; }
    /* A small or strongly zoomed window: the page scrolls as a whole, and nothing is squeezed. */
    @media (max-width: 51.99rem), (max-height: 34rem) {
      .room { height: auto; min-height: calc(100dvh - 3.5rem); }
      .bar { background: var(--bg); padding: 0.35rem 1rem; }
      .columns, .columns.two { display: flex; flex-direction: column; padding: 0 1rem; }
      .talk { flex: 1; }
      .story { overflow: visible; mask-image: none; }
      .slot, .writing .slot { height: 5rem; }
      .talking .story { mask-image: none; }
      .talking .story > .stage { flex: 1 0 12rem; }
      aside { order: -1; overflow: visible; }
    }
  `,
  template: `
    @if (!env.showsDevelopment()) { <h1>{{ t().title }}</h1> }
    @if (env.showsDevelopment()) {
      <app-guide-room [mood]="mood()" [sound]="sound" [left]="talk.confirming()" [slot]="slot" />
      <div class="room" [attr.lang]="lang()" [class.talking]="talkMode()" [class.writing]="!talkMode()">
        <div class="bar">
          <h1>{{ t().title }}</h1>
          <div class="mode" role="group" [attr.aria-label]="t().mode">
            <button type="button" [attr.aria-pressed]="talkMode()" (click)="toTalk()" data-guide="mode-talk">{{ t().talk }}</button>
            <button type="button" [attr.aria-pressed]="!talkMode()" (click)="toWrite()" data-guide="mode-write">{{ t().type }}</button>
          </div>
          <button type="button" class="help" [attr.aria-expanded]="flow.supportOpen()" (click)="help()" data-guide="help">{{ t().help }}</button>
          <button type="button" (click)="exit()" aria-describedby="guide-exit-note" data-guide="exit">{{ t().exit }}</button>
          <p class="exit-note" id="guide-exit-note">{{ t().exitNote }}</p>
        </div>

        <div class="columns" [class.two]="aside()">
          <div class="talk">
            <div class="story">
              @if (!flow.started()) {
                <div class="start">
                  @if (relay() !== undefined) {
                    @if (madeUp()) {
                      <p class="small" data-guide="made-up">{{ t().madeUp }} {{ t().madeUpWords }} {{ madeUpWords() }}.</p>
                    } @else {
                      <p class="small" data-guide="privacy">{{ t().privacy }}</p>
                    }
                  }
                  <!-- Closest to the greeting, so a low window doesn't scroll it away. -->
                  <p>{{ t().ai }}</p>
                  <p><strong>{{ t().inventedOnly }}</strong></p>
                </div>
              }
              @if (talkMode()) { <div class="stage" #stage></div> }

              <!-- Not announced as well while it's being read aloud. -->
              <ol role="log" [attr.aria-live]="talkMode() && talk.mic() === 'on' ? 'off' : 'polite'" [attr.aria-label]="t().title">
                @for (m of flow.messages(); track $index) {
                  @if (m.again !== undefined) {
                    <li class="again" data-guide="again"><ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ at: m.again, before: $index }" /></li>
                  }
                  <li [class]="m.who" [class.shown]="readable() === $index || $last && mayHearAgain()" [class.heard]="readable() !== $index" [class.current]="$last && flow.again() === null && !(talkMode() && draft().trim())" [class.aloud]="voice.reading() === $index" [attr.data-guide]="m.greeting ? 'greeting' : m.who">
                    <div class="who">{{ m.who === 'person' ? t().you : m.prepared ? t().prepared : t().guide }}@if (m.playing) {<ng-container>, {{ t().as }} {{ m.playing }}</ng-container>}</div>
                    <p class="said" [class.long]="m.text.length > 420">@for (s of pieces(m); track $index) {<span [class.now]="s.n === voice.sentence()">{{ s.text }}</span>}</p>
                    @if (voice.ready() && mayListen(m) && !(talkMode() && (talk.mic() !== 'off' || !$last))) {
                      @if (voice.reading() === $index) {
                        <button type="button" class="listen" (click)="voice.hush()" data-guide="stop-listening">{{ t().stopListening }}</button>
                        @if (voice.preparing()) { <span class="small">{{ t().preparingSound }}</span> }
                      } @else {
                        <button type="button" class="listen" [disabled]="voice.stage() === 'asking' || voice.stage() === 'listening'" (click)="listen($index)" data-guide="listen">{{ t().listen }}</button>
                      }
                    }
                  </li>
                }
                @if (flow.again() !== null) {
                  <li class="again shown" [class.current]="!draft().trim()" data-guide="going-back">
                    <ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ at: flow.again(), before: flow.messages().length }" />
                    <button type="button" (click)="flow.again.set(null)" data-guide="cancel-again">{{ t().cancel }}</button>
                  </li>
                }
              </ol>
              <!-- The line the person goes back to, said again. -->
              <ng-template #line let-at="at" let-before="before">
                <div class="who"><strong>{{ t().nth(tryNumber(at, before)) }}</strong> · {{ flow.messages()[at].playing }}</div>
                <p>{{ flow.messages()[at].text }}</p>
              </ng-template>

              @if (talkMode() && (draft().trim() || talk.view() === 'editing')) {
                <div class="words" animate.leave="going" data-guide="words">
                  <div class="who">{{ t().you }}</div>
                  @if (talk.view() === 'editing') {
                    <textarea #words [attr.aria-label]="t().message" [value]="draft()" (input)="write($any($event.target).value)" data-guide="edit-words"></textarea>
                  } @else {
                    <p class="said" aria-live="polite">{{ draft() }}</p>
                  }
                  @if (brought()) { <p class="small brought" data-guide="brought">{{ t().brought }}</p> }
                </div>
              }

              @if (compared(); as m) {
                <app-guide-paths [t]="t()" [moment]="m" (keep)="keepSentence($event)" (closed)="comparing.set(null)" data-guide="paths" />
              }

              @if (flow.waiting() && !(talkMode() && talk.mic() === 'on')) { <p class="small waiting" role="status" data-guide="waiting">{{ t().waiting }}</p> }
              @if (flow.waiting() && slow()) { <p class="problem" role="status" data-guide="slow">{{ flow.supportOpen() ? t().slowOpen : t().slow }}</p> }
              @if (flow.problem(); as why) {
                <div class="problem" role="status" data-guide="problem">
                  <p>{{ why === 'blocked' ? t().blocked : why === 'unchecked' ? t().unchecked : why === 'limit' || why === 'refused' ? t().limit : t().noReply }}</p>
                  @if (why !== 'limit' && why !== 'refused') { <button type="button" (click)="retry()" data-guide="retry">{{ t().retry }}</button> }
                </div>
              }

            </div>

            @if (talkMode() && stage(); as space) { <app-guide-captions [saying]="readable() === voice.reading() ? null : voice.saying()" [look]="captions()" [stage]="space.nativeElement" [slot]="slot" /> }

            <div class="write">
              @if (flow.playing(); as role) {
                <div class="playing" role="status" data-guide="playing">
                  <span>{{ t().playing }} <strong>{{ role }}</strong></span>
                  <button type="button" class="primary" (click)="flow.stopPlaying()" data-guide="stop">{{ t().stopPlaying }}</button>
                </div>
              }
              <div class="slot" #slot></div>
              @if (talkMode()) {
                <app-guide-talk-bar [talk]="talk" [t]="t()" [ready]="!!voice.ready() && relay() !== undefined" [hasWords]="!!draft().trim()" [waiting]="flow.waiting()" (send)="send()" (edit)="edit()" />
              } @else {
                <label for="guide-message">{{ t().message }}</label>
                <textarea #box id="guide-message" [value]="draft()" (input)="write($any($event.target).value)" (keydown.enter)="enter($any($event))" aria-describedby="guide-keys" data-guide="input"></textarea>
                @if (brought()) { <p class="small brought" data-guide="brought">{{ t().brought }}</p> }
                @if (heard()) { <p class="brought" role="status" data-guide="heard">{{ t().heard }}</p> }
                <div class="sending">
                  <button type="button" (click)="send()" [disabled]="!draft().trim() || flow.waiting() || relay() === undefined" data-guide="send">{{ t().send }}</button>
                  <span class="small" id="guide-keys">{{ t().keys }}</span>
                </div>
                <div class="sending" data-guide="voice">
                  @if (voice.ready()) {
                    @switch (voice.stage()) {
                      @case ('idle') { <button type="button" (click)="voice.speak(lang())" data-guide="speak">{{ t().speak }}</button> }
                      @case ('listening') { <button type="button" class="primary" (click)="doneSpeaking()" data-guide="done-speaking">{{ t().doneSpeaking }}</button> }
                    }
                    @if (voice.stage() !== 'idle') { <button type="button" (click)="voice.cancel()" data-guide="cancel-speaking">{{ t().cancel }}</button> }
                    <span class="small" role="status" data-guide="voice-status">{{ voiceStatus() }}</span>
                    @if (voice.stage() === 'listening') { <span class="small" data-guide="seconds">{{ t().listening(voice.seconds()) }}</span> }
                  } @else if (voice.ready() === false) {
                    <span class="small" data-guide="voice-off">{{ t().voiceOff }}</span>
                    <button type="button" (click)="lookAgain()" data-guide="look-again">{{ t().lookAgain }}</button>
                  }
                </div>
              }
              <p class="small emergency" data-guide="emergency">{{ t().emergency }}</p>
              <div class="quiet">
                <div class="lang" role="group" [attr.aria-label]="t().language">
                  <button type="button" [attr.aria-pressed]="lang() === 'en'" (click)="speakIn('en')" lang="en">English</button>
                  <button type="button" [attr.aria-pressed]="lang() === 'tr'" (click)="speakIn('tr')" lang="tr">Türkçe</button>
                </div>
                <button type="button" [attr.aria-expanded]="notesOpen()" (click)="notesOpen.set(!notesOpen())" data-guide="notes">{{ t().notes }}</button>
                @if (mayTry()) { <button type="button" [attr.aria-expanded]="exercisesOpen()" (click)="exercisesOpen.set(!exercisesOpen())" data-guide="exercises">{{ t().exercises }}</button> }
                @if (flow.canGoBack()) { <button type="button" [attr.aria-expanded]="momentsOpen()" (click)="momentsOpen.set(!momentsOpen())" data-guide="go-back">{{ t().goBack }}</button> }
                @if (flow.started()) { <button type="button" (click)="fresh()" data-guide="fresh">{{ t().fresh }}</button> }
                @if (talkMode()) { <label><input type="checkbox" [checked]="talk.askFirst()" (change)="talk.setAskFirst($any($event.target).checked)" data-guide="ask-first" />{{ t().sendMyself }}</label>
                  <app-guide-caption-picker [t]="t()" [look]="captions()" (lookChange)="choose($event)" /> }
              </div>
            </div>
          </div>

          @if (aside()) {
            <aside>
              @if (flow.supportOpen()) {
                <section class="support" role="alert" data-guide="support">
                  <h2>{{ t().helpTitle }}</h2>
                  <div class="where" role="group" [attr.aria-label]="t().helpWhere">
                    <span>{{ t().helpWhere }}</span>
                    <button type="button" [attr.aria-pressed]="inTurkiye()" (click)="inTurkiye.set(true)" data-guide="in-turkiye">{{ t().turkiye }}</button>
                    <button type="button" [attr.aria-pressed]="!inTurkiye()" (click)="inTurkiye.set(false)" data-guide="elsewhere">{{ t().elsewhere }}</button>
                  </div>
                  @if (inTurkiye()) {
                    <p><strong>{{ t().help112 }}</strong></p>
                    <p>{{ t().help183 }}</p>
                    <p class="small">{{ t().helpLine }}</p>
                    <p>{{ t().helpPerson }}</p>
                  } @else {
                    <p><strong>{{ t().helpElsewhere }}</strong></p>
                  }
                  <button type="button" (click)="flow.supportOpen.set(false)" data-guide="close-help">{{ t().close }}</button>
                </section>
              }
              @if (momentsOpen() && flow.canGoBack()) {
                <section data-guide="moments">
                  <app-guide-moments [t]="t()" [moments]="flow.moments()" [waiting]="flow.waiting()" (again)="goBack($event)" (compare)="compare($event)" (closed)="momentsOpen.set(false)" />
                </section>
              }
              @if (exercisesOpen() && mayTry()) {
                <section data-guide="exercise-list">
                  <app-guide-exercises [t]="t()" [waiting]="flow.waiting() || suggesting()" (opened)="openExercise($event)" (closed)="exercisesOpen.set(false)" />
                </section>
              }
              @if (notesOpen()) {
                <section data-guide="note-list">
                  <app-guide-notes-panel [notes]="notes" [t]="t()" [lang]="lang()" [canSuggest]="flow.hasReply()" [suggesting]="suggesting()" [message]="suggestMessage()" [suggestions]="suggestions()" (suggest)="suggest()" (dropped)="drop($event)" />
                </section>
              }
            </aside>
          }
        </div>
      </div>
    }
  `,
  host: { '(window:beforeunload)': 'beforeUnload($event)', '(document:visibilitychange)': 'hidden()', '(document:keydown)': 'key($event)', '(document:click)': 'welcome()' },
})
export class LabGuidePage {
  protected readonly env = inject(AppEnvironment);
  private readonly transport = inject(GuideTransport);
  private readonly router = inject(Router);
  private readonly visit = inject(GuideVisit);
  /** The conversation the person left open for an exercise, if they've come back from one. */
  private readonly kept = this.visit.take();
  protected readonly flow = this.kept?.flow ?? new GuideFlow();
  protected readonly notes = new GuideNotes();
  private readonly device = inject(VoiceDevice);
  protected readonly voice = new GuideVoice(this.device);
  protected readonly talk = new GuideTalk(this.voice, this.device, {
    lang: () => this.lang(),
    draft: () => this.draft(),
    write: (text) => this.write(text),
    send: () => void this.send(),
    waiting: () => this.flow.waiting(),
    read: (at, from) => this.readAloud(at, from),
    text: (at) => this.flow.messages()[at]?.text ?? '',
    look: () => this.t().look,
  });
  /** Talking comes first. Without the voice program, the page is for writing. */
  private readonly wantsTalk = signal(this.kept?.talk ?? true);
  protected readonly talkMode = computed(() => this.wantsTalk() && this.voice.ready() !== false);
  /** How the Guide's spoken words are shown. The person's choice, and nothing else changes it. */
  protected readonly captions = signal(keptCaptions());
  protected readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  /** The newest message, if the person has heard it: to the end, or until they started to talk. */
  private readonly heardOf = signal<Message | null>(null);
  /**
   * While talking: the message that has to be read, whatever the captions are. A safety message, a reply that isn't
   * being heard and wasn't, and the person's own message when no reply came to it.
   */
  protected readonly readable = computed<number | null>(() => {
    const at = this.flow.messages().length - 1;
    const m = this.flow.messages()[at];
    if (!this.talkMode() || !m) return null;
    if (m.who === 'person') return this.flow.problem() ? at : null;
    if (serious(m)) return at;
    return !this.voice.ready() || this.voice.reading() === at || this.talk.toRead() === at || this.heardOf() === m ? null : at;
  });
  /** What was heard can be heard again while the microphone is off. */
  protected readonly mayHearAgain = computed(() => {
    const last = this.flow.messages().at(-1);
    return this.talk.mic() === 'off' && !!last && last.who === 'guide' && this.voice.reading() === null;
  });
  /** What the wave shows: whose turn it is, or that nothing is being heard or said. */
  protected readonly mood = computed<Mood>(() => {
    if (this.voice.reading() !== null) return 'speaking';
    if (this.flow.waiting() && !this.talk.talking()) return 'waiting';
    if (!this.talkMode()) return 'rest';
    switch (this.talk.view()) {
      case 'start':
      case 'asking':
        return 'start';
      case 'listening':
        return 'listening';
      case 'writing':
        return 'writing';
      case 'confirm':
        return 'sending';
      case 'held':
        return 'waiting';
      default:
        return 'rest';
    }
  });
  /** How that voice sounds now. The wave asks with every picture, so the page isn't drawn again for each sound. */
  protected readonly sound = (): Sounding | null => (this.voice.reading() !== null ? this.voice.sounding() : this.talk.mic() === 'on' ? this.talk.sounding() : null);
  protected readonly mayListen = mayListen;
  /** The greeting is said in one piece. */
  protected readonly pieces = (m: Message) => (m.greeting ? [{ text: m.text, n: 0 }] : piecesOf(m.text));
  protected readonly lang = signal<PageLanguage>(this.kept?.lang ?? 'en');
  protected readonly t = computed(() => TEXT[this.lang()]);
  protected readonly madeUpWords = computed(() => MADE_UP_WORDS[this.lang()].join(', '));
  protected readonly draft = signal(this.kept?.draft ?? '');
  /** The writing box holds something the person brought from an exercise. */
  protected readonly brought = signal(this.kept?.brought ?? false);
  /** The writing box holds something that was spoken, so words may be wrong or missing. */
  protected readonly heard = signal(this.kept?.heard ?? false);
  protected readonly voiceStatus = computed(() => {
    const [t, stage, trouble] = [this.t(), this.voice.stage(), this.voice.trouble()];
    return stage === 'asking' ? t.allowMic : stage === 'writing' ? t.writingDown : stage === 'listening' ? '' : trouble ? t.voiceTrouble[trouble] : t.voicePrivacy;
  });
  /**
   * The relay, null without one, undefined until checked. Looked for only when a conversation starts, so
   * what the page says about where the words go stays true for the whole conversation.
   */
  protected readonly relay = signal<Relay | null | undefined>(this.kept?.relay);
  protected readonly madeUp = computed(() => !this.relay() || this.relay()!.madeUp);
  protected readonly notesOpen = signal(this.kept?.notesOpen ?? false);
  protected readonly exercisesOpen = signal(false);
  /** Not after a sign of danger, or a blocked message: the same rule as for going back in a practice. */
  protected readonly mayTry = computed(() => noDanger(this.flow.messages()));
  /** The answers in a practice that can be tried again, and the moment whose tries are side by side, if the person asked for it. */
  protected readonly momentsOpen = signal(false);
  protected readonly comparing = signal<number | null>(null);
  protected readonly compared = computed(() => (this.flow.canGoBack() ? this.flow.moments().find((m) => m.line === this.comparing() && m.tries.length > 1) : undefined));
  protected readonly aside = computed(() => this.notesOpen() || this.flow.supportOpen() || (this.momentsOpen() && this.flow.canGoBack()) || (this.exercisesOpen() && this.mayTry()));
  protected readonly slow = signal(false);
  private slowTimer?: ReturnType<typeof setTimeout>;
  /** Which help the panel shows: it follows the country, not the language. Türkiye first; other countries once theirs is checked. */
  protected readonly inTurkiye = signal(this.kept?.inTurkiye ?? true);
  protected readonly suggesting = signal(false);
  protected readonly suggestions = signal<readonly Draft[]>(this.kept?.suggestions ?? []);
  private readonly suggestResult = signal<'none' | 'failed' | null>(null);
  protected readonly suggestMessage = computed(() => (this.suggestResult() === 'none' ? this.t().noSuggestions : this.suggestResult() === 'failed' ? this.t().suggestFailed : ''));
  /** The greeting was spoken, or the conversation goes on from an earlier visit. */
  private greeted = !!this.kept;
  /** They've already had a conversation on this page. */
  private met = false;
  private readonly box = viewChild<ElementRef<HTMLTextAreaElement>>('box');
  private readonly words = viewChild<ElementRef<HTMLTextAreaElement>>('words');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    if (!this.kept) this.greet();
    inject(DestroyRef).onDestroy(() => this.silence());
    effect(() => {
      this.draft();
      this.voice.sentence();
      this.voice.reading();
      if (this.talkMode()) this.showLast();
    });
    // What was just opened is in view, also when the column was scrolled. Help comes last, so it always wins.
    effect(() => this.exercisesOpen() && this.reveal('exercise-list'));
    effect(() => this.momentsOpen() && this.reveal('moments'));
    effect(() => this.notesOpen() && this.reveal('note-list'));
    effect(() => this.flow.supportOpen() && this.reveal('support'));
    afterNextRender(() => {
      if (this.env.showsDevelopment()) void this.voice.look().then(() => this.welcome());
      if (this.relay() === undefined) void this.findRelay();
      if (!this.kept) return;
      this.box()?.nativeElement.focus();
      this.showLast();
    });
  }

  /** The Guide's first words, on the screen. Someone it has already met isn't asked who they are again. */
  private greet(): void {
    this.flow.greet(this.met || this.notes.sent().length ? this.t().greetingAgain : this.t().greeting);
  }

  /**
   * Says the greeting aloud, once, as soon as it can be heard. If the browser doesn't allow sound yet, it's
   * said when the person first presses something. Never over someone who is writing or looking for help.
   */
  protected async welcome(): Promise<void> {
    if (this.greeted || document.hidden || !this.talkMode() || !this.voice.ready() || !this.flow.messages()[0]?.greeting || this.flow.started() || this.flow.supportOpen() || this.draft().trim() || this.talk.talking() || this.talk.writing()) return;
    this.greeted = true;
    if ((await this.talk.greet(0)) === 'blocked') this.greeted = false;
  }

  private async findRelay(): Promise<void> {
    this.relay.set(undefined);
    this.relay.set(await this.transport.health());
  }

  private ask(req: GuideRequest): Promise<Shown> {
    const sent = { ...req, page: this.lang() };
    return this.relay() ? this.transport.ask(sent) : this.transport.madeUp(sent);
  }

  /** Opens an exercise on its own page, as Try it does. The conversation waits in memory until the person is back. */
  protected openExercise(condition: ExerciseId): void {
    if (this.flow.waiting() || this.suggesting() || !this.mayTry()) return;
    this.visit.keep({ flow: this.flow, lang: this.lang(), t: this.t(), draft: this.draft(), brought: this.brought(), heard: this.heard(), talk: this.wantsTalk(), relay: this.relay(), suggestions: this.suggestions(), notesOpen: this.notesOpen(), inTurkiye: this.inTurkiye() });
    void this.router.navigate(['/session'], { queryParams: { mode: 'try', condition } });
  }

  protected write(text: string): void {
    this.draft.set(text);
    if (text.trim()) return;
    this.brought.set(false);
    this.heard.set(false);
  }

  /** Puts what was heard after what is already in the writing box. Only the person sends it. */
  protected async doneSpeaking(): Promise<void> {
    const text = await this.voice.finish();
    if (!text) return;
    this.write([this.draft().trimEnd(), text].filter(Boolean).join(' '));
    this.heard.set(true);
    this.box()?.nativeElement.focus();
  }

  protected listen(at: number): void {
    void this.readAloud(at, 0);
  }

  private async readAloud(at: number, from: number): Promise<ReadEnd> {
    const all = this.flow.messages();
    const m = all[at];
    if (!m.greeting && !mayListen(m)) return 'stopped';
    const end = await (m.greeting ? this.voice.read(at, m.text, this.lang(), 0, true) : this.voice.read(at, m.text, languageOfReply(m.text, all.slice(0, at)), from));
    if (end === 'done' || (end === 'stopped' && this.talk.mic() === 'on')) this.heardOf.set(m);
    return end;
  }

  protected choose(style: CaptionStyle): void {
    this.captions.set(style);
    keepCaptions(style);
  }

  /** Microphone and voices off, and nothing still on its way. */
  private silence(): void {
    this.talk.stop();
    this.voice.stop();
  }

  protected toTalk(): void {
    if (this.talkMode()) return;
    this.voice.stop();
    this.wantsTalk.set(true);
    if (this.voice.ready() === false) void this.voice.look().then(() => this.welcome());
    else void this.welcome();
    this.showLast();
  }

  /** What was said and not sent is in the writing box. */
  protected toWrite(): void {
    if (!this.talkMode()) return;
    this.talk.suspend('paused');
    this.voice.hush();
    if (this.draft().trim()) this.heard.set(true);
    this.wantsTalk.set(false);
    setTimeout(() => this.box()?.nativeElement.focus());
    this.showLast();
  }

  /** Someone who is already writing isn't taken away from it when the voice program is found. */
  protected async lookAgain(): Promise<void> {
    if (this.flow.started() || this.draft().trim()) this.wantsTalk.set(false);
    await this.voice.look();
    void this.welcome();
  }

  protected speakIn(lang: PageLanguage): void {
    if (lang === this.lang()) return;
    this.lang.set(lang);
    if (this.talk.mic() === 'on') this.talk.prepareLook();
    if (this.flow.started() || !this.flow.messages().length) return;
    // The greeting is said again, in the other language.
    this.voice.hush();
    this.greet();
    this.greeted = false;
    void this.welcome();
  }

  /** Someone who needs help now may be about to make a call, so the microphone goes off. */
  protected help(): void {
    this.flow.supportOpen.set(!this.flow.supportOpen());
    if (!this.flow.supportOpen()) return;
    this.talk.suspend('paused');
    this.voice.hush();
  }

  protected edit(): void {
    this.talk.edit();
    setTimeout(() => this.words()?.nativeElement.focus());
  }

  protected hidden(): void {
    if (document.hidden) this.talk.suspend('paused');
    else void this.welcome();
  }

  /** Esc stops the Guide's voice. While talking: Esc turns the microphone and the voice off, and the space bar interrupts the Guide. */
  protected key(e: KeyboardEvent): void {
    if (!this.talkMode() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (this.talk.mic() === 'off') return e.key === 'Escape' ? this.voice.hush() : void this.welcome();
    if (e.key === 'Escape') this.talk.suspend('paused');
    else if (e.key === ' ' && this.voice.reading() !== null && !(e.target as Element).closest?.('button, a, input, textarea, select, summary')) this.talk.interrupt();
    else return;
    e.preventDefault();
  }

  protected enter(e: KeyboardEvent): void {
    if (e.shiftKey || e.isComposing) return;
    e.preventDefault();
    void this.send();
  }

  protected async send(): Promise<void> {
    if (this.relay() === undefined || !this.flow.say(this.draft())) return;
    this.write('');
    this.talk.sent();
    // A comparison would stand between the newest reply and the writing box.
    this.comparing.set(null);
    this.box()?.nativeElement.focus();
    await this.reply();
  }

  protected async retry(): Promise<void> {
    this.flow.retry();
    await this.reply();
  }

  /** Asks for the Guide's next reply, the first time or again. */
  protected async reply(): Promise<void> {
    const { req, round } = this.flow.ask(this.notes.sent());
    this.showLast();
    clearTimeout(this.slowTimer);
    this.slow.set(false);
    const timer = (this.slowTimer = setTimeout(() => {
      this.slow.set(true);
      this.showLast();
    }, SLOW_MS));
    const taken = this.flow.receive(await this.ask(req), round);
    clearTimeout(timer);
    if (taken) {
      const at = this.flow.messages().length - 1;
      this.talk.replied(this.flow.problem() ? null : at, this.flow.messages()[at]);
    }
    this.showLast();
  }

  /**
   * Brings the newest thing into view, just above the wave: the last message, or what is said below it.
   */
  private showLast(): void {
    setTimeout(() => {
      const page = this.host.nativeElement;
      const newest =
        (this.talkMode() ? (page.querySelector<HTMLElement>('.shown.aloud .now') ?? page.querySelector<HTMLElement>('.words')) : null) ??
        [...page.querySelectorAll<HTMLElement>('.problem, .waiting')].at(-1) ??
        page.querySelector<HTMLElement>(this.talkMode() ? 'ol li.shown:last-child' : 'ol li:last-child');
      if (!newest) return;
      newest.style.scrollMarginBottom = '12px';
      newest.scrollIntoView?.({ block: 'nearest' });
    });
  }

  /** Scrolls the column beside the conversation, never the page, to one of its parts. */
  private reveal(part: string): void {
    setTimeout(() => {
      const column = this.host.nativeElement.querySelector('aside');
      const section = column?.querySelector(`[data-guide="${part}"]`);
      if (column && section) column.scrollTop += section.getBoundingClientRect().top - column.getBoundingClientRect().top;
    });
  }

  /** Which try at a line begins at this place in the conversation. */
  protected tryNumber(line: number, before: number): number {
    return (this.flow.moments().find((m) => m.line === line)?.tries.filter((x) => x.start < before).length ?? 0) + 1;
  }

  protected goBack(line: number): void {
    this.flow.goBack(line);
    this.momentsOpen.set(false);
    this.comparing.set(null);
    this.box()?.nativeElement.focus();
    this.showLast();
  }

  protected compare(line: number): void {
    this.comparing.set(line);
    this.momentsOpen.set(false);
    setTimeout(() => this.host.nativeElement.querySelector('app-guide-paths')?.scrollIntoView?.({ block: 'start' }));
  }

  /** Puts the sentence with the suggestions, as something they could say. Only the person saves it. */
  protected keepSentence(x: Try): void {
    const text = `${this.t().couldSay} “${x.messages[0].text}”`;
    if (!this.suggestions().some((s) => s.text === text)) this.suggestions.update((all) => [...all, { text, kind: 'plan' }]);
    this.notesOpen.set(true);
    this.reveal('note-list');
  }

  protected async suggest(): Promise<void> {
    this.suggestResult.set(null);
    this.suggesting.set(true);
    const { req, round } = this.flow.askForNotes(this.notes.sent());
    const found = this.flow.suggestions(await this.ask(req), round);
    if (found === 'late') return;
    this.suggesting.set(false);
    if (found === 'none') this.suggestResult.set('failed');
    else if (!found.length) this.suggestResult.set('none');
    else this.suggestions.set(found.map((s) => ({ ...s })));
  }

  protected drop(s: Draft): void {
    this.suggestions.update((all) => all.filter((x) => x !== s));
  }

  protected fresh(): void {
    if (this.flow.started() && !confirm(this.t().notSaved)) return;
    this.silence();
    this.flow.reset();
    if (this.talkMode()) this.write('');
    this.momentsOpen.set(false);
    this.exercisesOpen.set(false);
    this.comparing.set(null);
    this.suggestions.set([]);
    this.suggesting.set(false);
    this.suggestResult.set(null);
    this.met = true;
    this.greeted = false;
    this.greet();
    void this.welcome();
    this.box()?.nativeElement.focus();
    void this.findRelay();
  }

  /** Replaces this page, so Back doesn't return to it. The browser's history still lists it. */
  protected goTo = (url: string): void => location.replace(url);

  /** Takes the page off the screen at once, without asking. The conversation is dropped first; saved notes stay. */
  protected exit(): void {
    this.silence();
    this.flow.reset();
    this.write('');
    this.suggestions.set([]);
    this.notesOpen.set(false);
    this.goTo(EXIT_TO);
  }

  /** For the route: leaving the page ends the conversation, so it asks first. Not for an exercise: the conversation waits. */
  mayLeave(): boolean {
    return !!this.visit.open() || !this.flow.started() || confirm(this.t().leave);
  }

  protected beforeUnload(e: BeforeUnloadEvent): void {
    if (this.flow.started()) e.preventDefault();
  }
}
