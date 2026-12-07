import { CS_NOT_ENOUGH, fill } from '../../../content';
import type { Composed, Statement } from '../../shared/visual';
import { InPlacePhase, InPlaceView, composeInPlace } from '../in-place';
import type { Meaning } from '../meaning';
import { drawnOnly } from '../objects';
import { OPEN_READING, OWN_ADDED, OWN_FIRST, SituationFacets } from './facets';
import { CS3_SCENES } from './meanings';

/**
 * CS3's picture (cs3-integration-proposal.md, Phase B): one composition for all six situations, drawn
 * from CS3's answers given as closed facets only (`shared/visual/visual.ts`: a request never carries
 * typed text). The Visual Lab's review states (`pages/lab/cs3/cs3-states.ts`) are drawn through the same
 * function, so the accepted baselines (R2, `docs/visual-reviews.md` entry 7) are what CS3 shows.
 */
export const CS3_COMPOSITION = { id: 'cs3.situation', version: 1 } as const;

export { OWN_ADDED, OWN_FIRST };
export type { SituationFacets };
const OPEN = OPEN_READING;

const optionsOf = (s: Statement): string[] => [...((s.say as { options?: readonly string[] }).options ?? [])];

/**
 * The meaning with the person's own readings added: each an open figure, as "something I haven't
 * thought of" is, named only by the content's caption ("Your own explanation"). Nothing is said about
 * them, so nothing more is drawn, and what the person wrote never reaches the picture.
 */
export function withOwnReadings(m: Meaning, own: readonly { id: string }[]): Meaning {
  if (!own.length) return m;
  const open = m.readings[OPEN];
  const readings = { ...m.readings };
  for (const o of own) readings[o.id] = { elements: open?.elements ?? [], statements: [], origin: 'content' };
  const statements = m.rep.statements.map((s) =>
    s.say.p === 'alternatives' ? ({ ...s, say: { ...s.say, options: [...optionsOf(s).filter((x) => x !== OPEN), ...own.map((o) => o.id), OPEN] } } as Statement) : s,
  );
  const caption = CS_NOT_ENOUGH.scene.own_caption;
  return { ...m, rep: { ...m.rep, statements }, readings, words: { ...m.words, ...Object.fromEntries(own.map((o) => [o.id, caption])) } };
}

/** Every reading that can be looked at, in CS3's order, the person's own after them and the open one last. */
export function explorable(m: Meaning): string[] {
  const alternatives = m.rep.statements.find((s) => s.say.p === 'alternatives');
  const options = alternatives ? optionsOf(alternatives) : Object.keys(m.readings);
  return options.filter((id) => m.readings[id]);
}

/** The text alternative for each state (content v5's drafts): what the picture shows, in the order a sighted person meets it. */
export function altText(m: Meaning, view: InPlaceView): string {
  const a = CS_NOT_ENOUGH.scene.alt;
  const event = fill(a.event, { observed: m.words['observed'], drawn: m.words['alt.event'] ?? '' }).trim();
  const marks = fill(a.marks, { n: view.shown.length });
  switch (view.phase) {
    case 'event':
      return `${event} ${a.closed}`;
    case 'explore':
      return view.focus ? `${event} ${fill(a.looked, { reading: m.words[view.focus] })} ${marks} ${m.words['note']}` : `${event} ${a.closed} ${marks} ${m.words['note']}`;
    case 'step': {
      const id = view.step?.id.replace(/^step-/, '');
      const label = CS_NOT_ENOUGH.find.options.find((o) => o.id === id)?.label;
      if (!label) return `${event} ${marks}`;
      return id === 'leave' ? `${event} ${a.leave} ${marks}` : `${event} ${fill(a.step, { step: label })} ${marks}`;
    }
    case 'close':
      return `${event} ${a.quiet} ${marks}`;
  }
}

const PHASES: readonly InPlacePhase[] = ['event', 'explore', 'step', 'close'];
const OWNS: Readonly<Record<string, readonly string[]>> = { none: [], first: [OWN_FIRST], added: [OWN_ADDED], both: [OWN_FIRST, OWN_ADDED] };

/** The picture for CS3's facets, with drawn figures only; null for anything it doesn't know. */
export function situationPicture(facets: SituationFacets): Composed | null {
  const scene = CS3_SCENES.find((s) => s.id === facets['situation']);
  const phase = PHASES.find((p) => p === facets['phase']);
  const own = OWNS[facets['own'] ?? 'none'];
  if (!scene || !phase || !own) return null;
  const m = withOwnReadings(scene.meaning, own.map((id) => ({ id })));
  const shown = explorable(m);
  const look = facets['look'];
  const find = facets['find'];
  const view: InPlaceView =
    phase === 'explore'
      ? { phase, shown, focus: look && shown.includes(look) ? look : null }
      : phase === 'step'
        ? { phase, shown, focus: null, step: find && Object.hasOwn(scene.steps, find) ? { id: `step-${find}`, reading: scene.steps[find] } : undefined }
        : { phase, shown, focus: null };
  return drawnOnly(() => composeInPlace(m, view, altText(m, view), CS3_COMPOSITION));
}
