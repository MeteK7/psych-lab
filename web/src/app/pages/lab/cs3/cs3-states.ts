import { Composed } from '../../../shared/visual';
import { CS3_COMPOSITION, SituationFacets, situationPicture } from '../../../scenes/cs3/situation';
import { CS3_SCENES } from '../../../scenes/cs3/meanings';
import { explorable } from './cs3-flow';

/**
 * Every state CS3 shows, for each of its six situations: the R2 review's material and its accepted
 * screenshot baselines (`docs/visual-reviews.md` entry 7). Each is drawn through the function CS3's own
 * visual source uses (`scenes/cs3/situation.ts`), from the same closed facets, so the baselines are what
 * CS3 shows.
 */
export { CS3_COMPOSITION };

export interface Cs3State {
  /** `<situation>.<state>`, e.g. `no_reply.explore-busy`. */
  key: string;
  situation: string;
  /** What a reviewer is looking at, in words. */
  name: string;
  /** The facets CS3 asks with for this state. */
  facets: SituationFacets;
  composed: () => Composed;
}

export function cs3States(): Cs3State[] {
  const out: Cs3State[] = [];
  for (const sc of CS3_SCENES) {
    const state = (key: string, name: string, facets: Omit<SituationFacets, 'situation'>) => {
      const all = { situation: sc.id, ...facets };
      out.push({ key: `${sc.id}.${key}`, situation: sc.id, name, facets: all, composed: () => situationPicture(all)! });
    };
    state('event', 'Step 2: what happened', { phase: 'event' });
    state('explore', 'Step 3: none looked at', { phase: 'explore' });
    for (const id of explorable(sc.meaning)) state(`explore-${id}`, `Step 3: ${id}`, { phase: 'explore', look: id });
    state('explore-own', 'Step 3: your own explanation', { phase: 'explore', own: 'added', look: 'own_added' });
    state('step', 'Step 4: no step chosen', { phase: 'step' });
    for (const id of Object.keys(sc.steps)) state(`step-${id}`, `Step 4: ${id}`, { phase: 'step', find: id });
    state('close', 'Step 5: after the rating', { phase: 'close' });
  }
  return out;
}
