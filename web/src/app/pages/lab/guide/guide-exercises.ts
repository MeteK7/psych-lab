import { Component, computed, inject, input, output } from '@angular/core';

import type { ExerciseId } from '../../../api/types';
import { AREAS, isOpen } from '../../../areas';
import { offeredExercise } from '../../../experiences/offered';
import type { ExerciseInfo } from '../../../experiences/registry';
import { AppEnvironment } from '../../../shared/app-environment';
import type { GuideText } from './guide-text';

/**
 * The platform's Try it exercises, beside the conversation, in the words the area pages use. The person
 * opens this list; nothing in it is recommended, and the Guide isn't told about it.
 */
@Component({
  selector: 'app-guide-exercises',
  styles: `
    h2 { font-size: 1.15rem; margin: 0 0 0.5rem; }
    h3 { font-size: 0.95rem; margin: 1rem 0 0.25rem; }
    p { margin: 0 0 0.5rem; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { border-top: 1px solid var(--border); padding: 0.6rem 0; }
    .small { font-size: 0.9rem; color: var(--muted); }
    .open { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; margin: 0; }
  `,
  template: `
    <h2>{{ t().exercises }}</h2>
    <p>{{ t().exercisesIntro }}</p>
    @if (t().exercisesLanguage; as note) { <p class="small" data-guide="exercises-language">{{ note }}</p> }
    <div lang="en">
      @for (topic of topics(); track topic.title) {
        <h3>{{ topic.title }}</h3>
        <ul>
          @for (e of topic.exercises; track e.value) {
            <li>
              <strong [id]="'guide-exercise-' + $index + '-' + topic.at">{{ e.label }}</strong>
              <p class="small">{{ e.description }}</p>
              <p class="open">
                <button type="button" [disabled]="waiting()" [attr.aria-describedby]="'guide-exercise-' + $index + '-' + topic.at" (click)="opened.emit(e.value)" [attr.data-exercise]="e.value">{{ t().openExercise }}</button>
                <span class="small">{{ t().minutes(e.minutes) }}</span>
                @if (e.experimental) { <span class="badge">Experimental</span> }
              </p>
            </li>
          }
        </ul>
      }
    </div>
    <button type="button" (click)="closed.emit()" data-guide="close-exercises">{{ t().close }}</button>
  `,
})
export class GuideExercises {
  private readonly environment = inject(AppEnvironment);
  readonly t = input.required<GuideText>();
  /** A reply is on its way. It has to arrive here first: it may open support. */
  readonly waiting = input(false);
  readonly opened = output<ExerciseId>();
  readonly closed = output<void>();

  protected readonly topics = computed(() =>
    AREAS.filter((a) => isOpen(a, this.environment.showsDevelopment()))
      .flatMap((a) => a.topics ?? [])
      .map((topic, at) => ({ at, title: topic.title, exercises: topic.experiences.map((v) => offeredExercise(v, this.environment)).filter((e): e is ExerciseInfo => !!e) }))
      .filter((topic) => topic.exercises.length),
  );
}
