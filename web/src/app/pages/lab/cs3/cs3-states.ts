import { Composed } from '../../../shared/visual';
import { InPlaceView, composeInPlace } from '../stage/in-place';
import { CS3_SCENES } from '../stage/semantic/cs3-meanings';
import { OWN_ADDED, altText, explorable, withOwnReadings } from './cs3-flow';

/**
 * Every state CS3 would show, for each of its six situations, drawn as one composition: the R2
 * review's material (`docs/visual-reviews.md`) and, once accepted, its screenshot baselines. One name
 * for all six, because one composer draws them all; Phase B's visual source uses the same name.
 */
export const CS3_COMPOSITION = { id: 'cs3.situation', version: 1 } as const;

export interface Cs3State {
  /** `<situation>.<state>`, e.g. `no_reply.explore-busy`. */
  key: string;
  situation: string;
  /** What a reviewer is looking at, in words. */
  name: string;
  composed: () => Composed;
}

/** The viewer's own added reading: its words never reach the picture, so any will do. */
const OWN = [{ id: OWN_ADDED, text: 'own' }];

export function cs3States(): Cs3State[] {
  const out: Cs3State[] = [];
  for (const sc of CS3_SCENES) {
    const shown = explorable(sc.meaning);
    const state = (key: string, name: string, view: InPlaceView, m = sc.meaning) =>
      out.push({ key: `${sc.id}.${key}`, situation: sc.id, name, composed: () => composeInPlace(m, view, altText(m, view), CS3_COMPOSITION) });
    state('event', 'Step 2: what happened', { phase: 'event', shown, focus: null });
    state('explore', 'Step 3: none looked at', { phase: 'explore', shown, focus: null });
    for (const id of shown) state(`explore-${id}`, `Step 3: ${id}`, { phase: 'explore', shown, focus: id });
    const own = withOwnReadings(sc.meaning, OWN);
    state('explore-own', 'Step 3: your own explanation', { phase: 'explore', shown: explorable(own), focus: OWN_ADDED }, own);
    state('step', 'Step 4: no step chosen', { phase: 'step', shown, focus: null });
    for (const [id, reading] of Object.entries(sc.steps)) state(`step-${id}`, `Step 4: ${id}`, { phase: 'step', shown, focus: null, step: { id: `step-${id}`, reading } });
    state('close', 'Step 5: after the rating', { phase: 'close', shown, focus: null });
  }
  return out;
}
