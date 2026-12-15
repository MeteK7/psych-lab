import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';

import { fill } from '../../../../content';
import { RatingScale } from '../../../shared/rating-scale';
import { Option, OptionList } from './option-list';
import {
  Answers, CS3_V7, NO_ANSWERS, Worded, aboutDoing, asksAgain, asksForIdea, asksRather, canGoByWhatTheyKnow, changeFollow, choice, composedSentence,
  doingPhrase, dontKnow, happened, hasIdea, idea, imagined, isDoing, known, leftOver, markedPhrases, note, quoted, ready, toggleChange,
  wantsNothing, whatTheyDid, worded,
} from './v7-rules';
import { WordMarks } from './word-marks';

/** start, the six steps, the end page, or stopped. */
type Place = 'start' | 1 | 2 | 3 | 4 | 5 | 6 | 'end' | 'stopped';

/**
 * CS3 revised (v7) in the Lab: "Not enough to go on" in six steps, as approved on 2026-12-15. The text is
 * in content/cs-not-enough.v7.json and every rule in v7-rules.ts; this component only shows them. Within a
 * step, the next question appears once the one before it is answered. It has no picture: the Visual System
 * was out of scope. Nothing is saved or sent: the answers live in this component and go with it.
 */
@Component({
  selector: 'app-cs-not-enough-v7',
  imports: [OptionList, RatingScale, WordMarks],
  template: `
    @let x = a();
    <h1>{{ c.title }}</h1>
    @switch (place()) {
      @case ('start') {
        <p class="lead">{{ c.start.intro }}</p>
        <h2 tabindex="-1" #focusTarget>{{ c.start.what_happens_label }}</h2>
        <ol>
          @for (line of c.start.what_happens; track line) {
            <li>{{ line }}</li>
          }
        </ol>
        <p>{{ c.start.about }}</p>
        <button class="primary" type="button" (click)="go(1)">{{ c.start.begin }}</button>
      }
      @case ('stopped') {
        <h2 tabindex="-1" #focusTarget>Exercise stopped</h2>
        <button type="button" (click)="again()">Start again</button>
      }
      @case ('end') {
        <h2 tabindex="-1" #focusTarget>{{ c.end.did_label }}</h2>
        <p data-v7="did">{{ did().join(' ') }}</p>
        <section class="card" aria-labelledby="v7-note">
          <h3 id="v7-note">{{ c.end.note_label }}</h3>
          <dl>
            @for (line of noteLines(); track line.label) {
              <dt>{{ line.label }}</dt>
              <dd>{{ line.text }}</dd>
            }
          </dl>
          <p class="copy">
            <button type="button" (click)="copy()">{{ c.end.copy }}</button>
            <span class="muted">{{ c.end.not_saved }}</span>
            <span role="status">{{ copied() }}</span>
          </p>
        </section>
        <section aria-labelledby="v7-questions">
          <h3 id="v7-questions">{{ c.end.questions_label }}</h3>
          <ol>
            @for (question of c.end.questions; track question) {
              <li>{{ question }}</li>
            }
          </ol>
        </section>
        <p class="muted">{{ say(c.end.finished, { time: finishedAt() }) }}</p>
        <button class="primary" type="button" (click)="again()">{{ c.done }}</button>
      }
      @default {
        <h2 tabindex="-1" #focusTarget>{{ stepTitle() }}</h2>
        @switch (place()) {
          @case (1) {
            <p class="safety">{{ c.tell.safety }}</p>
            @if (situation(); as s) {
              <p class="quote" data-v7="situation">{{ s.text }}</p>
            } @else {
              <p>{{ c.tell.intro }}</p>
            }
            <label class="field">
              <span class="ask">{{ c.tell.ask }}</span>
              <textarea rows="4" data-v7="telling" [value]="x.telling" (input)="put({ telling: value($event) })"></textarea>
              <span class="sub">{{ c.tell.private }}</span>
            </label>
            @if (situation(); as s) {
              @if (examples()) {
                <div class="list" data-v7="examples">
                  @for (example of s.examples; track example) {
                    <button type="button" (click)="put({ telling: example })">“{{ example }}”</button>
                  }
                </div>
              } @else {
                <p><button type="button" (click)="examples.set(true)">{{ c.tell.examples_button }}</button></p>
              }
              <p><button type="button" (click)="imagine(null)">{{ c.tell.own_instead }}</button></p>
            } @else {
              <div class="list" role="group" aria-labelledby="v7-given" data-v7="situations">
                <p class="ask" id="v7-given">{{ c.tell.given_label }}</p>
                @for (s of c.tell.situations; track s.id) {
                  <button type="button" (click)="imagine(s.id)">{{ s.text }}</button>
                }
              </div>
            }
            <app-rating-scale [item]="c.tell.certainty" [value]="x.before" (valueChange)="put({ before: $event, noIdea: false })" />
            <label class="check">
              <input type="checkbox" data-v7="no-idea" [checked]="x.noIdea" (change)="put({ noIdea: !x.noIdea, before: null })" />
              {{ c.tell.no_idea }}
            </label>
          }
          @case (2) {
            <p class="ask">{{ c.sort.ask }}</p>
            <p class="hint">{{ c.sort.help }}</p>
            <app-word-marks [text]="x.telling" [label]="c.sort.ask" [marked]="x.marked" (markedChange)="put({ marked: $event })" />
            @if (!x.sorted) {
              <button class="primary" type="button" data-v7="sorted" (click)="put({ sorted: true })">{{ c.done }}</button>
            } @else {
              @if (phrases().length) {
                <p class="note" role="status">{{ say(c.sort.marked, { words: quotedPhrases() }) }}</p>
                <label class="field">
                  <span class="ask">{{ left() ? c.sort.left : c.sort.left_empty }}</span>
                  <textarea rows="3" data-v7="happened" [value]="x.happened ?? left()" (input)="put({ happened: value($event) })"></textarea>
                </label>
              } @else if (asksForIdea()) {
                <app-option-list [legend]="c.sort.unmarked" [options]="yesNo" [value]="x.hasUnmarkedIdea === null ? null : x.hasUnmarkedIdea ? 'yes' : 'no'"
                                 (valueChange)="put({ hasUnmarkedIdea: $event === 'yes' })" />
                @if (x.hasUnmarkedIdea) {
                  <label class="field">
                    <span class="ask">{{ c.sort.idea_ask }}</span>
                    <textarea rows="2" data-v7="idea" [value]="x.ideaText" (input)="put({ ideaText: value($event) })"></textarea>
                  </label>
                }
              }
              @if (hasIdea()) {
                <label class="field">
                  <span class="ask">{{ c.sort.know_ask }} <span class="optional">({{ c.sort.optional }})</span></span>
                  <span class="sub">{{ c.sort.know_help }}</span>
                  <textarea rows="3" data-v7="know" [value]="x.know" (input)="put({ know: value($event) })"></textarea>
                </label>
                <dl class="card" data-v7="together">
                  <dt>{{ c.sort.happened_label }}</dt>
                  <dd>{{ happened() }}</dd>
                  @if (known().length) {
                    <dt>{{ c.sort.know_label }}</dt>
                    <dd>{{ known().join('\\n') }}</dd>
                  }
                  <dt>{{ c.sort.idea_label }}</dt>
                  <dd>{{ idea() }}</dd>
                </dl>
                @if (x.before !== null) {
                  <p>{{ say(c.sort.rested, { n: x.before }) }}</p>
                }
                <app-option-list [legend]="c.sort.basis_ask" [options]="c.sort.basis" [value]="x.basis" (valueChange)="put({ basis: $event })" />
                @if (follow(c.sort.basis, x.basis); as text) {
                  <p class="note" role="status">{{ text }}</p>
                }
              } @else if (!phrases().length && (x.noIdea || x.hasUnmarkedIdea === false)) {
                <p class="note" role="status">{{ c.sort.no_idea }}</p>
              }
            }
          }
          @case (3) {
            <p>{{ c.doing.intro }}</p>
            <app-option-list [legend]="t(c.doing.ask)" [options]="doingOptions()" [value]="x.doing" (valueChange)="put({ doing: $any($event) })"
                             [ownLabel]="c.own_label" [own]="x.doingOwn" (ownChange)="put({ doingOwn: $event })" />
            @if (x.doing === 'none') {
              <p class="note" role="status">{{ t(c.doing.none) }}</p>
            }
            @if (isDoing()) {
              @if (hasIdea()) {
                <fieldset class="ticks">
                  <legend>{{ c.doing.change_ask }}</legend>
                  @for (option of changeOptions(); track option.id) {
                    <label class="check">
                      <input type="checkbox" [value]="option.id" [checked]="x.change.includes(option.id)" (change)="put({ change: toggleChange(x.change, option.id) })" />
                      {{ option.label }}
                    </label>
                  }
                </fieldset>
                @if (changeFollow(); as text) {
                  <p class="note" role="status">{{ t(text) }}</p>
                }
              }
              @if (!hasIdea() || x.change.length) {
                <app-option-list [legend]="t(c.doing.helped_ask)" [options]="c.doing.helped" [value]="x.helped" (valueChange)="put({ helped: $event })" />
                @if (follow(c.doing.helped, x.helped); as text) {
                  <div class="note" role="status">
                    <p>{{ text }}</p>
                    @if (about(); as more) {
                      <p>{{ more }}</p>
                    }
                  </div>
                }
                @if (x.helped === 'yes' && !imagined()) {
                  <label class="field">
                    <span class="ask">{{ c.doing.learned_label }} <span class="optional">({{ c.sort.optional }})</span></span>
                    <textarea rows="2" data-v7="learned" [value]="x.learned" (input)="put({ learned: value($event) })"></textarea>
                  </label>
                }
              }
            }
          }
          @case (4) {
            <app-option-list [legend]="c.find.want_ask" [options]="c.find.want" [value]="x.want" (valueChange)="put({ want: $event, dontKnow: null })"
                             [ownLabel]="c.own_label" [own]="x.wantOwn" (ownChange)="put({ wantOwn: $event, dontKnow: null })" />
            @if (wantsNothing()) {
              <p class="note" role="status">{{ t(c.find.nothing) }}</p>
              @if (canGo()) {
                <app-option-list [legend]="t(c.find.choice_ask)" [options]="calmChoices" [value]="choice()" (valueChange)="put({ choice: $any($event) })" />
              }
            } @else if (x.want) {
              <app-option-list [legend]="c.find.would_change_ask" [options]="c.find.would_change" [value]="x.wouldChange" (valueChange)="put({ wouldChange: $event })" />
              @if (follow(c.find.would_change, x.wouldChange); as text) {
                <p class="note" role="status">{{ text }}</p>
                <app-option-list [legend]="c.find.source_ask" [options]="c.find.source" [value]="x.source" (valueChange)="put({ source: $event })" />
              }
              @if (follow(c.find.source, x.source); as text) {
                <p class="note" role="status">{{ text }}</p>
                <app-option-list [legend]="t(c.find.choice_ask)" [help]="c.find.choice_help" [options]="choices()" [value]="choice()" (valueChange)="put({ choice: $any($event) })" />
              }
            }
          }
          @case (5) {
            @switch (choice()) {
              @case ('ask') {
                <label class="field">
                  <span class="ask">{{ c.step.ask.ask }}</span>
                  <span class="sub">{{ c.step.ask.help }}</span>
                  <span class="sub openings">
                    @for (opening of c.step.ask.openings; track opening) {
                      <span>{{ opening }}</span>
                    }
                  </span>
                  <textarea rows="3" data-v7="message" [value]="x.message" (input)="put({ message: value($event), messageMarked: [], messageChanged: x.messageChecked })"></textarea>
                </label>
                @if (!x.messageRead) {
                  <p><button type="button" data-v7="message-read" [disabled]="!x.message.trim()" (click)="put({ messageRead: true })">{{ c.done }}</button></p>
                } @else if (x.message.trim()) {
                  @if (hasIdea()) {
                    <dl class="card">
                      <dt>{{ c.sort.idea_label }}</dt>
                      <dd>{{ idea() }}</dd>
                    </dl>
                    <p class="ask">{{ c.step.ask.check_ask }}</p>
                    <app-word-marks [text]="x.message" [label]="c.step.ask.check_ask" [marked]="x.messageMarked" (markedChange)="put({ messageMarked: $event })" />
                    @if (!x.messageChecked) {
                      <p><button type="button" data-v7="message-checked" (click)="put({ messageChecked: true })">{{ c.done }}</button></p>
                    } @else {
                      <p class="note" role="status">{{ x.messageMarked.length ? c.step.ask.marked : x.messageChanged ? c.step.ask.read_again : c.step.ask.unmarked }}</p>
                    }
                  } @else {
                    <p class="note" role="status">{{ c.step.ask.read_again }}</p>
                  }
                  @if (!hasIdea() || x.messageChecked) {
                    <app-option-list [legend]="c.step.ask.when_ask" [options]="c.step.ask.when" [value]="x.when" (valueChange)="put({ when: $event })" />
                    @if (x.when) {
                      <p class="note" role="status">{{ c.step.ask.after }}</p>
                    }
                  }
                }
              }
              @case ('check') {
                <label class="field">
                  <span class="ask">{{ t(c.step.check.what_ask) }}</span>
                  <input type="text" data-v7="check-what" [value]="x.checkWhat" (input)="put({ checkWhat: value($event) })" />
                </label>
                <label class="field">
                  <span class="ask">{{ c.step.check.help_ask }}</span>
                  <input type="text" data-v7="check-help" [disabled]="x.checkNothing" [value]="x.checkHelp" (input)="put({ checkHelp: value($event) })" />
                </label>
                <label class="check">
                  <input type="checkbox" data-v7="check-nothing" [checked]="x.checkNothing" (change)="put({ checkNothing: !x.checkNothing })" />
                  {{ c.step.check.nothing }}
                </label>
                @if (x.checkNothing || x.checkHelp.trim()) {
                  <p class="note" role="status">{{ x.checkNothing ? c.step.check.unnamed : c.step.check.named }}</p>
                }
              }
              @case ('wait') {
                <app-option-list [legend]="c.step.wait.until_ask" [options]="c.step.wait.until" [value]="x.until" (valueChange)="put({ until: $event })"
                                 [ownLabel]="c.own_label" [own]="x.untilOwn" (ownChange)="put({ untilOwn: $event })" />
                @if (x.until) {
                  <app-option-list [legend]="c.step.wait.then_ask" [options]="c.step.wait.then" [value]="x.then" (valueChange)="put({ then: $event })" />
                  @if (x.then) {
                    <p class="note" role="status">{{ c.step.wait.after }}</p>
                  }
                }
              }
              @case ('leave') {
                @if (!wantsNothing()) {
                  <label class="field">
                    <span class="ask">{{ c.step.leave.dont_know }}</span>
                    <input type="text" data-v7="dont-know" [value]="dontKnow()" (input)="put({ dontKnow: value($event) })" />
                  </label>
                }
                <label class="field">
                  <span class="ask">{{ c.step.leave.ask }}</span>
                  <span class="sub">{{ c.step.leave.help }}</span>
                  <textarea rows="2" data-v7="can-do" [disabled]="x.carryOn" [value]="x.canDo" (input)="put({ canDo: value($event) })"></textarea>
                </label>
                <label class="check">
                  <input type="checkbox" data-v7="carry-on" [checked]="x.carryOn" (change)="put({ carryOn: !x.carryOn })" />
                  {{ c.step.leave.carry_on }}
                </label>
                @if (examples()) {
                  <ul data-v7="examples">
                    @for (example of c.step.leave.examples; track example) {
                      <li>{{ example }}</li>
                    }
                  </ul>
                } @else {
                  <p><button type="button" (click)="examples.set(true)">{{ c.tell.examples_button }}</button></p>
                }
              }
              @case ('go') {
                <label class="field">
                  <span class="ask">{{ t(c.step.go.ask) }}</span>
                  <textarea rows="2" data-v7="go-what" [disabled]="x.goCarryOn" [value]="x.goWhat" (input)="put({ goWhat: value($event) })"></textarea>
                </label>
                <label class="check">
                  <input type="checkbox" data-v7="go-carry-on" [checked]="x.goCarryOn" (change)="put({ goCarryOn: !x.goCarryOn })" />
                  {{ c.step.go.carry_on }}
                </label>
                <label class="field">
                  <span class="ask">{{ c.step.go.again_ask }}</span>
                  <textarea rows="2" data-v7="go-again" [disabled]="x.goNothing" [value]="x.goAgain" (input)="put({ goAgain: value($event) })"></textarea>
                </label>
                <label class="check">
                  <input type="checkbox" data-v7="go-nothing" [checked]="x.goNothing" (change)="put({ goNothing: !x.goNothing })" />
                  {{ c.step.go.again_nothing }}
                </label>
                @if (examples()) {
                  <ul data-v7="examples">
                    @for (example of c.step.go.examples; track example) {
                      <li>{{ example }}</li>
                    }
                  </ul>
                } @else {
                  <p><button type="button" (click)="examples.set(true)">{{ c.tell.examples_button }}</button></p>
                }
                @if (ready()) {
                  <p class="note" role="status">{{ c.step.go.after }}</p>
                }
              }
            }
            <p><button type="button" (click)="go(4)">{{ c.step.choose_again }}</button></p>
          }
          @case (6) {
            @if (isDoing()) {
              <p>{{ say(t(c.later.notice), { doing: doingPhrase() }) }}</p>
              @if (asksRather()) {
                <app-option-list [legend]="c.later.rather_ask" [options]="rathers()" [value]="x.rather" (valueChange)="put({ rather: $event, sentence: null })"
                                 [ownLabel]="c.own_label" [own]="x.ratherOwn" (ownChange)="put({ ratherOwn: $event, sentence: null })" />
              }
            } @else {
              <p>{{ t(c.later.getting_on) }}</p>
              <app-option-list [legend]="t(c.later.helps_ask)" [options]="c.later.helps" [value]="x.helps" (valueChange)="put({ helps: $event, sentence: null })"
                               [ownLabel]="c.own_label" [own]="x.helpsOwn" (ownChange)="put({ helpsOwn: $event, sentence: null })" />
            }
            @if (composed(); as text) {
              <label class="field">
                <span class="ask">{{ c.later.sentence_label }}</span>
                <textarea rows="4" data-v7="sentence" [value]="x.sentence ?? text" (input)="put({ sentence: value($event) })"></textarea>
              </label>
            }
            @if (asksAgain()) {
              <app-rating-scale [item]="c.later.certainty" [value]="x.now" (valueChange)="put({ now: $event })" />
              @if (x.now !== null) {
                <p class="note" role="status">{{ say(c.later.compared, { before: x.before ?? 0, now: x.now }) }}</p>
              }
            }
          }
        }
        @if (!doneFirst()) {
          <button class="primary next" type="button" data-v7="next" [disabled]="!ready()" (click)="next()">{{ place() === 6 ? c.finish : c.next }}</button>
        }
        <button type="button" class="stop" (click)="go('stopped')">Stop the exercise</button>
      }
    }
  `,
  styles: `
    :host { display: block; max-width: 46rem; }
    h1 { margin-top: 0; }
    h2 { font-size: 1.15rem; }
    h3 { font-size: 1rem; margin: 0 0 0.5rem; }
    .lead { font-size: 1.1rem; }
    .safety, .note { border-left: 4px solid var(--accent); padding-left: 0.75rem; }
    .note { margin: 0 0 1.25rem; }
    .note p { margin: 0 0 0.4rem; }
    .note p:last-child { margin-bottom: 0; }
    .quote { font-size: 1.1rem; }
    .ask, .ticks legend { font-weight: 600; }
    .optional { font-weight: 400; color: var(--muted); }
    .hint, .sub { color: var(--muted); font-size: 0.95rem; }
    .hint { margin: 0 0 0.75rem; }
    .openings { display: flex; flex-direction: column; padding-left: 0.75rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 1rem; }
    .field textarea, .field input { font: inherit; padding: 0.5rem; width: 100%; box-sizing: border-box; resize: vertical; }
    .list { display: grid; gap: 0.4rem; margin: 0 0 1.25rem; }
    .list p { margin: 0 0 0.1rem; }
    .list button { text-align: left; }
    .ticks { border: 0; padding: 0; margin: 0 0 1rem; }
    .ticks legend { margin-bottom: 0.5rem; padding: 0; }
    .check { display: flex; gap: 0.5rem; align-items: flex-start; margin-bottom: 0.75rem; }
    .card { margin: 0 0 1.25rem; padding: 0.75rem 0.875rem; border: 1px solid var(--border); border-radius: 8px;
            background: color-mix(in srgb, var(--text) 4%, transparent); }
    dl { margin: 0; }
    dt { font-weight: 600; font-size: 0.95rem; }
    dd { margin: 0 0 0.6rem; white-space: pre-line; overflow-wrap: anywhere; }
    dd:last-child { margin-bottom: 0; }
    .copy { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; margin: 0.75rem 0 0; }
    .next { display: block; margin-top: 0.5rem; }
    .stop { display: block; margin-top: 1.5rem; }
  `,
})
export class CsNotEnoughV7 {
  protected readonly c = CS3_V7;
  private readonly injector = inject(Injector);
  private readonly focusTarget = viewChild<ElementRef<HTMLElement>>('focusTarget');

  protected readonly place = signal<Place>('start');
  /** Everything the person chose or wrote, in memory only. */
  readonly a = signal<Answers>(NO_ANSWERS);
  protected readonly examples = signal(false);
  protected readonly copied = signal('');
  protected readonly finishedAt = signal('');

  protected readonly say = fill;
  protected readonly toggleChange = toggleChange;
  protected readonly yesNo: Option[] = [{ id: 'yes', label: CS3_V7.sort.unmarked_yes }, { id: 'no', label: CS3_V7.sort.unmarked_no }];
  protected readonly calmChoices: Option[] = [CS3_V7.find.choice.find((o) => o.id === 'go')!, { id: 'leave', label: CS3_V7.find.leave_as_is }];

  protected readonly stepTitle = computed(() => {
    const n = this.place();
    return typeof n === 'number' ? fill(this.c.step_label, { n, name: this.c.steps[n - 1] }) : '';
  });
  protected readonly situation = computed(() => this.c.tell.situations.find((s) => s.id === this.a().situation));
  protected readonly imagined = computed(() => imagined(this.a()));
  protected readonly phrases = computed(() => markedPhrases(this.a().telling, this.a().marked));
  protected readonly quotedPhrases = computed(() => quoted(this.phrases()));
  protected readonly left = computed(() => leftOver(this.a().telling, this.a().marked));
  protected readonly asksForIdea = computed(() => asksForIdea(this.a()));
  protected readonly hasIdea = computed(() => hasIdea(this.a()));
  protected readonly idea = computed(() => idea(this.a()));
  protected readonly happened = computed(() => happened(this.a()));
  protected readonly known = computed(() => known(this.a()));
  protected readonly isDoing = computed(() => isDoing(this.a()));
  protected readonly doingPhrase = computed(() => doingPhrase(this.a()));
  protected readonly doingOptions = computed(() => this.options(this.c.doing.options));
  protected readonly changeOptions = computed(() => this.options(this.c.doing.change));
  protected readonly changeFollow = computed(() => changeFollow(this.a()));
  protected readonly about = computed(() => aboutDoing(this.a()));
  protected readonly wantsNothing = computed(() => wantsNothing(this.a()));
  protected readonly canGo = computed(() => canGoByWhatTheyKnow(this.a()));
  protected readonly choices = computed(() => this.c.find.choice.filter((o) => o.id !== 'go' || this.canGo()));
  protected readonly choice = computed(() => choice(this.a()));
  protected readonly dontKnow = computed(() => dontKnow(this.a()));
  protected readonly asksRather = computed(() => asksRather(this.a()));
  protected readonly rathers = computed<Option[]>(() => {
    const doing = this.a().doing;
    const given = doing && doing !== 'none' ? this.c.later.rather[doing] : [];
    return [{ id: 'right', label: this.c.later.right_for_me }, ...given.map((text) => ({ id: text, label: upper(text) })), { id: 'own', label: this.c.something_else }];
  });
  protected readonly composed = computed(() => composedSentence(this.a()));
  protected readonly asksAgain = computed(() => asksAgain(this.a()));
  protected readonly did = computed(() => whatTheyDid(this.a()));
  protected readonly noteLines = computed(() => note(this.a()));
  /** While a "Done" is waiting, "Next" isn't shown: one button to go on with at a time. */
  protected readonly doneFirst = computed(() => {
    const a = this.a();
    if (this.place() === 2) return !a.sorted;
    return this.place() === 5 && choice(a) === 'ask' && (!a.messageRead || (hasIdea(a) && !a.messageChecked));
  });
  protected readonly ready = computed(() => {
    const n = this.place();
    return typeof n === 'number' && ready(n, this.a());
  });

  protected put(change: Partial<Answers>): void {
    this.a.update((a) => ({ ...a, ...change }));
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected t(text: Worded): string {
    return worded(this.a(), text);
  }

  /** The text that follows an answer, if one is given. */
  protected follow(options: readonly { id: string; follow: Worded }[], id: string | null): string | null {
    const option = options.find((o) => o.id === id);
    return option ? this.t(option.follow) : null;
  }

  /** Choosing one of the six, or going back to their own. An example they used goes with its situation. */
  protected imagine(id: string | null): void {
    const used = this.situation()?.examples.includes(this.a().telling);
    this.put({ situation: id, ...(used ? { telling: '' } : {}) });
    this.examples.set(false);
  }

  protected next(): void {
    const n = this.place();
    if (typeof n !== 'number' || !this.ready()) return;
    if (n === 6) {
      this.finishedAt.set(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      this.go('end');
    } else {
      this.go((n + 1) as Place);
    }
  }

  protected go(place: Place): void {
    this.examples.set(false);
    this.place.set(place);
    afterNextRender(() => this.focusTarget()?.nativeElement.focus(), { injector: this.injector });
  }

  protected again(): void {
    this.a.set(NO_ANSWERS);
    this.copied.set('');
    this.go('start');
  }

  /** Goes to the clipboard only when the person asks, and is never sent anywhere. */
  protected async copy(): Promise<void> {
    const lines = this.noteLines().map((line) => `${line.label}: ${line.text}`);
    const questions = this.c.end.questions.map((q, i) => `${i + 1}. ${q}`);
    try {
      await navigator.clipboard.writeText([...lines, '', this.c.end.questions_label, ...questions].join('\n'));
      this.copied.set(this.c.end.copied);
    } catch {
      this.copied.set(this.c.end.copy_failed);
    }
  }

  private options(list: readonly { id: string; label: Worded }[]): Option[] {
    return list.map((o) => ({ id: o.id, label: this.t(o.label) }));
  }
}

const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
