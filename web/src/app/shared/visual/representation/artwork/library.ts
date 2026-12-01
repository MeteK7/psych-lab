import { VectorAsset } from './format';
import box from './library/box.vector.json';
import holding from './library/figure-holding.vector.json';
import reaching from './library/figure-reaching.vector.json';
import seatedB from './library/figure-seated-b.vector.json';
import seatedC from './library/figure-seated-c.vector.json';
import seated from './library/figure-seated.vector.json';
import standing from './library/figure-standing.vector.json';
import walking from './library/figure-walking.vector.json';
import handheld from './library/handheld.vector.json';
import laptop from './library/laptop.vector.json';

/**
 * S12 prepared artwork (2026-12-01): the approved library. Each asset was generated once at
 * authoring time, traced into three tones, reviewed, and picked by the project owner from three
 * candidates (docs/visual-stage-art.md §7). Each keeps its provenance (provider, model, brief, seed,
 * the reference it was made with), its licence and its review record. Only approved assets are
 * here: drafts stay in the Visual Lab.
 *
 * Named by form, not by what a scene means by it: a figure in a pose (standing, seated, walking,
 * holding something up, reaching forward), with two more seated figures told apart by hair and
 * clothing; a handheld screen, a laptop, a box. What a figure or a thing stands for is the
 * application's; the engine only places it. The drawn objects stay the fallback for everything.
 */
export type ArtForm =
  | 'figure-standing'
  | 'figure-seated'
  | 'figure-seated-b'
  | 'figure-seated-c'
  | 'figure-walking'
  | 'figure-holding'
  | 'figure-reaching'
  | 'handheld'
  | 'laptop'
  | 'box';

const asset = (a: unknown) => a as VectorAsset;

export const ARTWORK: Readonly<Record<ArtForm, VectorAsset>> = {
  'figure-standing': asset(standing),
  'figure-seated': asset(seated),
  'figure-seated-b': asset(seatedB),
  'figure-seated-c': asset(seatedC),
  'figure-walking': asset(walking),
  'figure-holding': asset(holding),
  'figure-reaching': asset(reaching),
  handheld: asset(handheld),
  laptop: asset(laptop),
  box: asset(box),
};

export const ART_FORMS = Object.keys(ARTWORK) as readonly ArtForm[];

/**
 * What each asset brings besides what it is named for (2026-12-01): things its picture includes. A
 * scene uses an asset only when its meaning supports everything it brings; otherwise the scene draws
 * without it, so a picture never adds what wasn't said (the walking figure's bag, for one).
 */
export const ART_BRINGS: Readonly<Record<ArtForm, readonly string[]>> = {
  'figure-standing': [],
  'figure-seated': ['seat'],
  'figure-seated-b': ['seat'],
  'figure-seated-c': ['seat'],
  'figure-walking': ['bag'],
  'figure-holding': ['handheld'],
  'figure-reaching': [],
  handheld: [],
  laptop: [],
  box: [],
};

/**
 * What an asset still lacks to be used in an application: approved, with its review (who and when),
 * its provenance (where it came from, by what model and brief), its licence, a placing anchor, a
 * silhouette, and tones to draw. Empty when it has everything.
 */
export function artworkProblems(a: VectorAsset): string[] {
  const out: string[] = [];
  if (a.status !== 'approved') out.push(`${a.id}: not approved`);
  if (!a.review?.by || !/^\d{4}-\d{2}-\d{2}$/.test(a.review.on ?? '')) out.push(`${a.id}: no review record (who, and when)`);
  if (a.origin.kind === 'generated' && (!a.origin.provider || !a.origin.model || !a.origin.seed || !Object.keys(a.origin.brief).length)) out.push(`${a.id}: incomplete provenance`);
  if (a.origin.kind === 'authored' && !a.origin.author) out.push(`${a.id}: no author`);
  if (a.origin.kind === 'derived' && (!a.origin.from || !a.origin.how)) out.push(`${a.id}: no record of what it was derived from, and how`);
  if (!a.rights?.trim()) out.push(`${a.id}: no terms of use`);
  if (!a.anchors['foot']) out.push(`${a.id}: no 'foot' anchor to place it by`);
  if (!a.outline) out.push(`${a.id}: no silhouette`);
  if (!a.parts.length) out.push(`${a.id}: nothing to draw`);
  return out;
}
