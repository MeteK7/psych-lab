/**
 * The words CS3 and its picture share (cs3-integration-proposal.md, Phase B): the request's name and its
 * closed facets. Plain constants, so CS3 can ask without loading the scene, which loads on demand.
 */

/** What CS3 asks for: its one composition, `cs3.situation`. */
export const CS3_SCENE_REQUEST = 'cs3.situation';

/** The ids of the person's own readings in the picture: drawn open, as "something else" is. */
export const OWN_FIRST = 'own_first';
export const OWN_ADDED = 'own_added';
/** The open reading ("Something I haven't thought of"): always last. */
export const OPEN_READING = 'unnamed';

/**
 * What CS3 asks with, in closed words only (a request never carries typed text):
 * - `situation`: one of CS3's situations, by content id;
 * - `phase`: `event` (Step 2), `explore` (Step 3), `step` (Step 4), `close` (Step 5, after its rating);
 * - `own`: which of the person's own readings there are (`none`, `first`, `added`, `both`), never their words;
 * - `look`: the reading looked at in Step 3 (a content id, `own_first` or `own_added`);
 * - `find`: the person's choice in Step 4 (a content id).
 * - `thoughts`: readings held as thoughts beside "You" (CS3 v6, Lab only): comma-separated ids, as `look` takes them.
 */
export type SituationFacets = Readonly<Record<string, string | undefined>>;

/** Which own readings there are, as the `own` facet says it. */
export function ownFacet(first: boolean, added: boolean): string {
  return first ? (added ? 'both' : 'first') : added ? 'added' : 'none';
}
