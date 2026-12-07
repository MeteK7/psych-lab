import { artwork } from '../../../shared/visual';
import { PREPARED, PreparedKey } from '../../../scenes/objects';
import type { VectorAsset } from '../../../scenes/vector-trace';
import pLaptop from './prepared/pilot/stage.laptop.vector.json';
import pLaptopSeen from './prepared/pilot/stage.laptop.preview.json';
import pHolding from './prepared/pilot/stage.person-holding.vector.json';
import pHoldingSeen from './prepared/pilot/stage.person-holding.preview.json';
import pSeated from './prepared/pilot/stage.person-seated.vector.json';
import pSeatedSeen from './prepared/pilot/stage.person-seated.preview.json';
import pStanding from './prepared/pilot/stage.person-standing.vector.json';
import pStandingSeen from './prepared/pilot/stage.person-standing.preview.json';
import pWalking from './prepared/pilot/stage.person-walking.vector.json';
import pWalkingSeen from './prepared/pilot/stage.person-walking.preview.json';
import pPhone from './prepared/pilot/stage.phone.vector.json';
import pPhoneSeen from './prepared/pilot/stage.phone.preview.json';
import aStanding1 from './prepared/full-set-a/stage.person-standing.vector.json';
import aStanding1Seen from './prepared/full-set-a/stage.person-standing.preview.json';
import aStanding2 from './prepared/full-set-a/stage.person-standing-2.vector.json';
import aStanding2Seen from './prepared/full-set-a/stage.person-standing-2.preview.json';
import aStanding3 from './prepared/full-set-a/stage.person-standing-3.vector.json';
import aStanding3Seen from './prepared/full-set-a/stage.person-standing-3.preview.json';
import { RUN_B } from './prepared/full-set-b';
import walkingFree from './prepared/derived/figure-walking-free.vector.json';

/**
 * Visual Lab, experimental (2026-12-01): sets of prepared artwork to compare with the drawn objects
 * on the stage (docs/visual-stage-art.md). Each set is one generation run's drafts, traced into
 * three tones; a subject may have several candidates, one of which is looked at at a time. Each
 * candidate keeps the original picture (512 px) beside its trace, so a person reviews what was
 * generated as well as what the tracer made of it. Everything here is a **draft** until a person
 * approves it: shown in the Lab only. Each file records its provider, model, brief, reference (if
 * any) and licence.
 */
export interface Candidate {
  asset: VectorAsset;
  /** The original picture, at 512 px. */
  original: string;
}

export interface ArtSet {
  id: string;
  name: string;
  /** What each subject has: its candidates, in the order they were made. */
  subjects: Partial<Record<PreparedKey, readonly Candidate[]>>;
}

const c = (asset: unknown, preview: { src: string }): Candidate => ({ asset: asset as VectorAsset, original: preview.src });

/** Which Lab subject each approved form stands in for. */
const FORM_KEY: Readonly<Record<artwork.ArtForm, PreparedKey>> = {
  'figure-standing': 'person-standing',
  'figure-seated': 'person-seated',
  'figure-seated-b': 'person-seated-b',
  'figure-seated-c': 'person-seated-c',
  'figure-walking': 'person-walking',
  'figure-holding': 'person-holding',
  'figure-reaching': 'person-pointing',
  handheld: 'phone',
  laptop: 'laptop',
  box: 'parcel',
};

/** The original picture of each approved asset, from the candidates it was picked from. */
function originalOf(form: artwork.ArtForm): string {
  const id = artwork.ARTWORK[form].id;
  if (form === 'figure-standing') return aStanding1Seen.src;
  const all = Object.values(RUN_B).flat() as readonly Candidate[];
  return all.find((c) => c.asset.id === id)?.original ?? '';
}

export const ART_SETS: readonly ArtSet[] = [
  {
    // Adopted into the Visual System (2026-12-01): the project owner's picks, one per subject.
    id: 'approved',
    name: 'Approved artwork (in the Visual System)',
    subjects: Object.fromEntries(artwork.ART_FORMS.map((f) => [FORM_KEY[f], [{ asset: artwork.ARTWORK[f], original: originalOf(f) }]])),
  },
  {
    // The approved artwork, and the derived bag-less walking figure (a draft, for your review): used
    // where the meaning doesn't support the approved figure's bag (2026-12-01).
    id: 'approved-derived',
    name: 'Approved artwork + derived walking figure (draft)',
    subjects: {
      ...Object.fromEntries(artwork.ART_FORMS.map((f) => [FORM_KEY[f], [{ asset: artwork.ARTWORK[f], original: originalOf(f) }]])),
      'person-walking-free': [{ asset: walkingFree as unknown as VectorAsset, original: originalOf('figure-walking') }],
    },
  },
  {
    id: 'pilot',
    name: 'Pilot drafts (3.1 Flash Image)',
    subjects: {
      'person-standing': [c(pStanding, pStandingSeen)],
      'person-seated': [c(pSeated, pSeatedSeen)],
      'person-walking': [c(pWalking, pWalkingSeen)],
      'person-holding': [c(pHolding, pHoldingSeen)],
      laptop: [c(pLaptop, pLaptopSeen)],
      // Drawn at an angle: its screen is found, but what the stage lays on it is upright.
      phone: [c(pPhone, pPhoneSeen)],
    },
  },
  {
    // Run A of the full set (2026-12-01): the reference candidates. Only the standing figure; the
    // other people and things stay drawn here. Picking one makes it Run B's reference, not approved art.
    id: 'full-set-a',
    name: 'Full set, Run A: reference candidates (Nano Banana 2.1)',
    subjects: {
      'person-standing': [c(aStanding1, aStanding1Seen), c(aStanding2, aStanding2Seen), c(aStanding3, aStanding3Seen)],
    },
  },
  {
    // The full set (2026-12-01): Run A's standing figures, candidate 1 (the reference) first, and
    // Run B's people (made with that reference) and props. All drafts until picked and approved.
    id: 'full-set',
    name: 'Full set: Run A and Run B (Nano Banana 2.1)',
    subjects: {
      'person-standing': [c(aStanding1, aStanding1Seen), c(aStanding2, aStanding2Seen), c(aStanding3, aStanding3Seen)],
      ...RUN_B,
    },
  },
];

/** Which candidate of each subject is looked at (the first when not said). */
export type Picks = Partial<Record<PreparedKey, number>>;

/** Puts a set's picked candidates in place of the drawn objects, or (no set) takes them all out again. */
export function usePrepared(set: ArtSet | undefined, picks: Picks = {}): void {
  for (const k of Object.keys(PREPARED) as PreparedKey[]) delete PREPARED[k];
  if (!set) return;
  for (const [k, list] of Object.entries(set.subjects) as [PreparedKey, readonly Candidate[]][]) PREPARED[k] = list[Math.min(picks[k] ?? 0, list.length - 1)].asset;
}
