import { Component, computed, inject, input, output, signal } from '@angular/core';

import { CS_NOT_ENOUGH, fill } from '../../../content';
import { StepId } from '../../flow/conditions';
import { Experience, StepOutcome } from '../../flow/step-outcome';
import { RatingScale } from '../../shared/rating-scale';
import {
  Answers, Worded, aboutDoing, asksAgain, asksForIdea, asksRather, canGoByWhatTheyKnow, changeFollow, choice, composedSentence, doingPhrase,
  dontKnow, happened, hasIdea, idea, imagined, isDoing, known, leftOver, markedPhrases, outcome, quoted, ready, toggleChange, wantsNothing, worded,
} from './cs-not-enough-rules';
import { CsStore } from './cs-store';
import { Option, OptionList } from './option-list';
import { WordMarks } from './word-marks';

/**
 * CS3 · Not enough to go on, in six steps (v7, docs/cs3-v7-full-description.md; approved and made live on
 * 2026-12-15). The text is in content/cs-not-enough.v7.json and every rule in cs-not-enough-rules.ts; this
 * component shows one step at a time, and the end page is cs-not-enough-end.ts. Within a step, the next
 * question appears once the one before it is answered. It has no picture.
 *
 * What the person writes stays in CsStore. Only the situation's id, what they chose to do and the two
 * ratings are reported, as before; Try it keeps none of them (flow/result-sink.ts).
 */
@Component({
  selector: 'app-cs-not-enough',
  imports: [OptionList, RatingScale, WordMarks],
  template: `
    @let x = a();
    @switch (stage()) {
      @case ('cs3_tell') {
        <p class="safety">{{ c.tell.safety }}</p>
        @if (situation(); as s) {
          <p class="quote" data-cs3="situation">{{ s.text }}</p>
        } @else {
          <p>{{ c.tell.intro }}</p>
        }
        <label class="field">
          <span class="ask">{{ c.tell.ask }}</span>
          <textarea rows="4" data-cs3="telling" [value]="x.telling" (input)="put({ telling: value($event) })"></textarea>
          <span class="sub">{{ c.tell.private }}</span>
        </label>
        @if (situation(); as s) {
          @if (examples()) {
            <div class="list" data-cs3="examples">
              @for (example of s.examples; track example) {
                <button type="button" (click)="put({ telling: example })">“{{ example }}”</button>
              }
            </div>
          } @else {
            <p><button type="button" (click)="examples.set(true)">{{ c.tell.examples_button }}</button></p>
          }
          <p><button type="button" (click)="imagine(null)">{{ c.tell.own_instead }}</button></p>
        } @else {
          <div class="list" role="group" aria-labelledby="cs3-given" data-cs3="situations">
            <p class="ask" id="cs3-given">{{ c.tell.given_label }}</p>
            @for (s of c.tell.situations; track s.id) {
              <button type="button" (click)="imagine(s.id)">{{ s.text }}</button>
            }
          </div>
        }
        <app-rating-scale [item]="c.tell.certainty" [value]="x.before" (valueChange)="put({ before: $event, noIdea: false })" />
        <label class="check">
          <input type="checkbox" data-cs3="no-idea" [checked]="x.noIdea" (change)="put({ noIdea: !x.noIdea, before: null })" />
          {{ c.tell.no_idea }}
        </label>
      }
      @case ('cs3_sort') {
        <p class="ask">{{ c.sort.ask }}</p>
        <p class="hint">{{ c.sort.help }}</p>
        <app-word-marks [text]="x.telling" [label]="c.sort.ask" [marked]="x.marked" (markedChange)="put({ marked: $event })" />
        @if (!x.sorted) {
          <button class="primary" type="button" data-cs3="sorted" (click)="put({ sorted: true })">{{ c.done }}</button>
        } @else {
          @if (phrases().length) {
            <p class="note" role="status">{{ say(c.sort.marked, { words: quotedPhrases() }) }}</p>
            <label class="field">
              <span class="ask">{{ left() ? c.sort.left : c.sort.left_empty }}</span>
              <textarea rows="3" data-cs3="happened" [value]="x.happened ?? left()" (input)="put({ happened: value($event) })"></textarea>
            </label>
          } @else if (asksForIdea()) {
            <app-option-list [legend]="c.sort.unmarked" [options]="yesNo" [value]="x.hasUnmarkedIdea === null ? null : x.hasUnmarkedIdea ? 'yes' : 'no'"
                             (valueChange)="put({ hasUnmarkedIdea: $event === 'yes' })" />
            @if (x.hasUnmarkedIdea) {
              <label class="field">
                <span class="ask">{{ c.sort.idea_ask }}</span>
                <textarea rows="2" data-cs3="idea" [value]="x.ideaText" (input)="put({ ideaText: value($event) })"></textarea>
              </label>
            }
          }
          @if (hasIdea()) {
            <label class="field">
              <span class="ask">{{ c.sort.know_ask }} <span class="optional">({{ c.sort.optional }})</span></span>
              <span class="sub">{{ c.sort.know_help }}</span>
              <textarea rows="3" data-cs3="know" [value]="x.know" (input)="put({ know: value($event) })"></textarea>
            </label>
            <dl class="card" data-cs3="together">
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
      @case ('cs3_doing') {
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
                <textarea rows="2" data-cs3="learned" [value]="x.learned" (input)="put({ learned: value($event) })"></textarea>
              </label>
            }
          }
        }
      }
      @case ('cs3_find_out') {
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
      @case ('cs3_step') {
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
              <textarea rows="3" data-cs3="message" [value]="x.message" (input)="put({ message: value($event), messageMarked: [], messageChanged: x.messageChecked })"></textarea>
            </label>
            @if (!x.messageRead) {
              <p><button type="button" data-cs3="message-read" [disabled]="!x.message.trim()" (click)="put({ messageRead: true })">{{ c.done }}</button></p>
            } @else if (x.message.trim()) {
              @if (hasIdea()) {
                <dl class="card">
                  <dt>{{ c.sort.idea_label }}</dt>
                  <dd>{{ idea() }}</dd>
                </dl>
                <p class="ask">{{ c.step.ask.check_ask }}</p>
                <app-word-marks [text]="x.message" [label]="c.step.ask.check_ask" [marked]="x.messageMarked" (markedChange)="put({ messageMarked: $event })" />
                @if (!x.messageChecked) {
                  <p><button type="button" data-cs3="message-checked" (click)="put({ messageChecked: true })">{{ c.done }}</button></p>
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
              <input type="text" data-cs3="check-what" [value]="x.checkWhat" (input)="put({ checkWhat: value($event) })" />
            </label>
            <label class="field">
              <span class="ask">{{ c.step.check.help_ask }}</span>
              <input type="text" data-cs3="check-help" [disabled]="x.checkNothing" [value]="x.checkHelp" (input)="put({ checkHelp: value($event) })" />
            </label>
            <label class="check">
              <input type="checkbox" data-cs3="check-nothing" [checked]="x.checkNothing" (change)="put({ checkNothing: !x.checkNothing })" />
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
                <input type="text" data-cs3="dont-know" [value]="dontKnow()" (input)="put({ dontKnow: value($event) })" />
              </label>
            }
            <label class="field">
              <span class="ask">{{ c.step.leave.ask }}</span>
              <span class="sub">{{ c.step.leave.help }}</span>
              <textarea rows="2" data-cs3="can-do" [disabled]="x.carryOn" [value]="x.canDo" (input)="put({ canDo: value($event) })"></textarea>
            </label>
            <label class="check">
              <input type="checkbox" data-cs3="carry-on" [checked]="x.carryOn" (change)="put({ carryOn: !x.carryOn })" />
              {{ c.step.leave.carry_on }}
            </label>
            @if (examples()) {
              <ul data-cs3="examples">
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
              <textarea rows="2" data-cs3="go-what" [disabled]="x.goCarryOn" [value]="x.goWhat" (input)="put({ goWhat: value($event) })"></textarea>
            </label>
            <label class="check">
              <input type="checkbox" data-cs3="go-carry-on" [checked]="x.goCarryOn" (change)="put({ goCarryOn: !x.goCarryOn })" />
              {{ c.step.go.carry_on }}
            </label>
            <label class="field">
              <span class="ask">{{ c.step.go.again_ask }}</span>
              <textarea rows="2" data-cs3="go-again" [disabled]="x.goNothing" [value]="x.goAgain" (input)="put({ goAgain: value($event) })"></textarea>
            </label>
            <label class="check">
              <input type="checkbox" data-cs3="go-nothing" [checked]="x.goNothing" (change)="put({ goNothing: !x.goNothing })" />
              {{ c.step.go.again_nothing }}
            </label>
            @if (examples()) {
              <ul data-cs3="examples">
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
        <p><button type="button" (click)="back.emit()">{{ c.step.choose_again }}</button></p>
      }
      @case ('cs3_later') {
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
            <textarea rows="4" data-cs3="sentence" [value]="x.sentence ?? text" (input)="put({ sentence: value($event) })"></textarea>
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
      <button class="primary next" type="button" data-cs3="next" [disabled]="!ready()" (click)="next()">{{ stage() === 'cs3_later' ? c.finish : c.next }}</button>
    }
  `,
  styles: `
    :host { display: block; max-width: 46rem; }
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
    .next { display: block; margin-top: 0.5rem; }
  `,
})
export class CsNotEnough implements Experience {
  readonly stage = input.required<StepId>();
  readonly completed = output<StepOutcome>();
  /** "Choose something else" (Step 5): back to the step before, with every answer kept. */
  readonly back = output<void>();

  protected readonly c = CS_NOT_ENOUGH;
  /** Everything the person chose or wrote, in memory only. */
  protected readonly a = inject(CsStore).cs3;
  protected readonly examples = signal(false);

  protected readonly say = fill;
  protected readonly toggleChange = toggleChange;
  protected readonly yesNo: Option[] = [{ id: 'yes', label: CS_NOT_ENOUGH.sort.unmarked_yes }, { id: 'no', label: CS_NOT_ENOUGH.sort.unmarked_no }];
  protected readonly calmChoices: Option[] = [CS_NOT_ENOUGH.find.choice.find((o) => o.id === 'go')!, { id: 'leave', label: CS_NOT_ENOUGH.find.leave_as_is }];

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
  /** While a "Done" is waiting, "Next" isn't shown: one button to go on with at a time. */
  protected readonly doneFirst = computed(() => {
    const a = this.a();
    if (this.stage() === 'cs3_sort') return !a.sorted;
    return this.stage() === 'cs3_step' && choice(a) === 'ask' && (!a.messageRead || (hasIdea(a) && !a.messageChecked));
  });
  protected readonly ready = computed(() => ready(this.stage(), this.a()));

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
    if (this.ready()) this.completed.emit(outcome(this.stage(), this.a()));
  }

  private options(list: readonly { id: string; label: Worded }[]): Option[] {
    return list.map((o) => ({ id: o.id, label: this.t(o.label) }));
  }
}

const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
