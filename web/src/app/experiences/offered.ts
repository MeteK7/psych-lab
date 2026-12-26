import type { ExerciseId } from '../api/types';
import type { AppEnvironment } from '../shared/app-environment';
import type { ExerciseInfo } from './registry';
import { exerciseInfo } from './registry';

/** An exercise as this build offers it: released ones everywhere, development-only ones in the development build only. */
export function offeredExercise(value: ExerciseId, environment: AppEnvironment): ExerciseInfo | undefined {
  const e = exerciseInfo(value);
  return e && (e.release === 'released' || environment.showsDevelopment()) && environment.offers(value) ? e : undefined;
}
