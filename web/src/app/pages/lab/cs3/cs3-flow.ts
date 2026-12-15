import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import type { Composed } from '../../../shared/visual';
import { InPlaceView, composeInPlace } from '../../../scenes/in-place';
import type { Meaning, Reading } from '../../../scenes/meaning';
import { OWN_ADDED, OWN_FIRST, altText, explorable, withOwnReadings } from '../../../scenes/cs3/situation';
import { Scenario } from '../stage/scenarios';
import { generatedScenario } from '../stage/semantic/generated';
import { composeStage } from '../stage/stage';

/**
 * Visual Lab, CS3 Stage 1a (2026-12-03): what the CS3 Lab page shows at each point of Steps 2–5, as
 * plain functions of what has been picked and rated on the page. Nothing here is saved or sent: the
 * page holds its answers in signals and forgets them on leaving.
 */

/** A pick on the page: a reading's id, or text the viewer wrote (only ever kept on the page). */
export interface LabPick {
  id: string;
  text: string;
}

export type LabStep = 2 | 3 | 4 | 5;
export type Direction = 'in-place' | 'side-by-side';

/** What the viewer has done on the page so far. */
export interface LabState {
  step: LabStep;
  first: LabPick | null;
  /** The reading looked at in Step 3 (never the same thing as a tick). */
  looked: string | null;
  /** The viewer's own added reading (Step 3's "Add"). */
  own: LabPick | null;
  find: string | null;
  /** The Step 5 rating: the closing frame waits for it. */
  after: number | null;
}

// The scene's own helpers (app/scenes/cs3/situation.ts), for the Lab page and its spec.
export { OWN_ADDED, OWN_FIRST, explorable, withOwnReadings };
/** What the picture calls a reading the viewer wrote (content v5): their words stay on the page's own button. */
export const OWN_CAPTION = CS_NOT_ENOUGH_V5.scene.own_caption;

/**
 * The side-by-side baseline names a feature with a word, where the in-place scene has a mark or a ring
 * alone. Lab-only wording: CS3 never draws the baseline.
 */
const BASELINE_FEATURES: Readonly<Record<string, string>> = { 'ft.unclear': '?', 'ft.bothered': 'bothered them', 'ft.grade': 'the grade', 'ft.whole': 'all of it' };

/** The viewer's own readings, as readings of the meaning. */
export function ownReadings(s: Pick<LabState, 'first' | 'own'>): LabPick[] {
  return [...(s.first?.id === 'own' ? [{ id: OWN_FIRST, text: s.first.text }] : []), ...(s.own ? [{ id: OWN_ADDED, text: s.own.text }] : [])];
}

/** The reading id of the viewer's first reading. */
export function firstId(s: Pick<LabState, 'first'>): string | null {
  return s.first ? (s.first.id === 'own' ? OWN_FIRST : s.first.id) : null;
}

/** What the in-place scene shows now; null where no picture belongs (Step 5 before its rating). */
export function inPlaceView(s: LabState, shown: readonly string[], steps: Readonly<Record<string, Reading>>): InPlaceView | null {
  switch (s.step) {
    case 2:
      return { phase: 'event', shown, focus: null };
    case 3:
      return { phase: 'explore', shown, focus: s.looked && shown.includes(s.looked) ? s.looked : null };
    case 4:
      return { phase: 'step', shown, focus: null, step: s.find && steps[s.find] ? { id: `step-${s.find}`, reading: steps[s.find] } : undefined };
    case 5:
      return s.after === null ? null : { phase: 'close', shown, focus: null };
  }
}

/** The picture for a state, in either direction; null where none belongs. */
export function figureFor(m: Meaning, s: LabState, direction: Direction, steps: Readonly<Record<string, Reading>>): Composed | null {
  const shown = explorable(m);
  const view = inPlaceView(s, shown, steps);
  if (!view) return null;
  if (direction === 'in-place') return composeInPlace(m, view, altText(m, view));
  // The baseline knows no steps: what happened on the left, and in Step 3 one possibility at a time
  // on the right; elsewhere its right side stays empty.
  const scenario: Scenario = generatedScenario({ ...m, words: { ...m.words, ...BASELINE_FEATURES } });
  const focus = view.phase === 'explore' ? view.focus : null;
  // DRAFT wording: what the baseline shows, which isn't what the in-place scene shows.
  const alt = `Left: what happened, as the existing stage draws it: ${m.words['observed']} Right: ${focus ? `one possible explanation, in a dashed frame: “${m.words[focus]}”.` : 'an empty dashed frame for possible explanations.'} ${m.words['note']}`;
  return composeStage(scenario.spec, { shown: view.phase === 'event' ? [] : shown, focus }, scenario.words, alt);
}
