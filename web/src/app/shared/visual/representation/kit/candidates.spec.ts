import { composeScene, lookupOf } from '../../composition/compose';
import type { Layer, SceneElement } from '../../composition/scene';
import { spacingWarnings } from '../../composition/spacing';
import { validateScene } from '../../composition/validate';
import { pathBounds } from '../../generation/curves';
import { changeMovers, changeProblems } from '../../motion/plan-motion';
import { CANDIDATE_FRAME, CandidateSet, FIT_FRAME, fitLayers, framesLayers, overlapLayers } from './candidates';

/**
 * S12 kit: one observation, several candidate accounts of it (prototypes, 2026-11-30). Neutral words
 * only; the Lab draws CS3's and a project example through the same functions.
 */
const WORDS = { observation: 'The thing observed.', a: 'One account.', b: 'A second account.', c: 'A third account.', d: 'A fourth account.', e: 'A fifth account.', open: 'One not yet named' };
const CANDIDATES = [
  { id: 'a', key: 'a' },
  { id: 'b', key: 'b' },
  { id: 'c', key: 'c' },
  { id: 'd', key: 'd' },
  { id: 'e', key: 'e' },
  { id: 'open', key: 'open', open: true },
];
const set = (consistent: string[], held = 'b'): CandidateSet => ({ observation: 'observation', candidates: CANDIDATES, consistent, held });
const DRAWS: Record<string, (s: CandidateSet) => Layer[]> = { fit: fitLayers, overlap: (s) => overlapLayers(s, 'seed'), frames: (s) => framesLayers(s, 'seed') };
const composed = (draw: (s: CandidateSet) => Layer[], s: CandidateSet) =>
  composeScene({ id: 'test.candidates', version: 1, theme: 'cognitive', size: draw === fitLayers ? FIT_FRAME : CANDIDATE_FRAME, layers: draw(s), alt: 'A test figure.' }, WORDS);
const elements = (layers: Layer[]) => layers.flatMap((l) => l.elements);
const byId = (layers: Layer[], id: string) => elements(layers).find((e) => e.id === id) as Extract<SceneElement, { kind: 'shape' }> | undefined;
const d = (e: SceneElement | undefined) => (e && e.kind === 'shape' && e.geometry.type === 'path' ? e.geometry.d : '');

const CASES: [string, CandidateSet][] = [
  ['only the held one', set([])],
  ['some marked', set(['a', 'd'])],
  ['all marked, the open one too', set(['a', 'c', 'd', 'e', 'open'])],
];

describe('S12 kit: one observation, several candidates (prototypes)', () => {
  for (const [name, draw] of Object.entries(DRAWS))
    for (const [what, s] of CASES)
      it(`${name}, ${what}: a valid composition, with no spacing warnings`, () => {
        const c = composed(draw, s);
        expect(validateScene(c.scene, lookupOf(c))).toEqual([]);
        expect(spacingWarnings(c.scene, lookupOf(c))).toEqual([]);
      });

  it('never changes the observation, whatever is marked', () => {
    for (const draw of Object.values(DRAWS)) {
      const before = draw(set([]));
      const after = draw(set(['a', 'c', 'e']));
      expect(byId(after, 'observation')).toEqual(byId(before, 'observation'));
    }
    // In each frame, the same marks, only moved to the frame.
    const frames = framesLayers(set(['a', 'c']), 'seed');
    const marks = ['a', 'b', 'c'].map((id) => d(byId(frames, `observation-${id}`)).split('M').length);
    expect(new Set(marks).size).toBe(1);
  });

  it('draws every candidate the same: the held one and the marked ones alike, in one size', () => {
    const layers = fitLayers(set(['a']));
    const pieces = CANDIDATES.map((c) => byId(layers, `piece-${c.id}`)!);
    const size = (e: SceneElement) => {
      const b = pathBounds(d(e))!;
      return [Math.round(b.width), Math.round(b.height)];
    };
    // Waiting pieces share one size; pieces in the gap share the gap's. Size never depends on the candidate.
    const inGap = (id: string) => id === 'piece-a' || id === 'piece-b';
    expect(new Set(pieces.filter((p) => inGap(p.id)).map((p) => JSON.stringify(size(p)))).size).toBe(1);
    expect(new Set(pieces.filter((p) => !inGap(p.id)).map((p) => JSON.stringify(size(p)))).size).toBe(1);
    // Held, marked and unmarked named candidates share one style; the open one is drawn open.
    expect(new Set(pieces.slice(0, 5).map((p) => JSON.stringify(p.style))).size).toBe(1);
    expect(byId(layers, 'piece-open')!.style.dash).toBe('tentative');
    // Every marked piece sits in the one gap, exactly where every other marked piece does.
    expect(d(byId(layers, 'piece-a'))).toBe(d(byId(layers, 'piece-b')));
    expect(d(byId(layers, 'piece-c'))).not.toBe(d(byId(layers, 'piece-a')));
  });

  it('fit: no gap outline once a piece fills it; every name in its own place; a line from a place only while its piece fits', () => {
    const empty: CandidateSet = { observation: 'observation', candidates: CANDIDATES, consistent: [] };
    expect(byId(fitLayers(empty), 'gap')).toBeDefined();
    const layers = fitLayers(set(['d']));
    expect(byId(layers, 'gap')).toBeUndefined();
    const all = elements(layers);
    const name = (id: string) => all.find((e) => e.id === `label-${id}`) as Extract<SceneElement, { kind: 'label' }>;
    // The held one's name sits in its own place in the row, like every other; the row is centred.
    const xs = CANDIDATES.map((c) => name(c.id).at[0]);
    expect(xs[0] + xs[xs.length - 1]).toBeCloseTo(CANDIDATE_FRAME.width, 5);
    expect(new Set(CANDIDATES.map((c) => name(c.id).at[1])).size).toBe(1);
    // Lines from the held and the marked places only.
    expect(all.filter((e) => e.id.startsWith('link-')).map((e) => e.id)).toEqual(['link-b', 'link-d']);
    // Names never move: marking one leaves every name where it was.
    const at = (ls: Layer[]) => elements(ls).filter((e) => e.id.startsWith('label-')).map((e) => (e.kind === 'label' ? e.at : null));
    expect(at(layers)).toEqual(at(fitLayers(set([]))));
  });

  it('overlap: each marked region covers the observation; an unmarked one keeps clear of it', () => {
    const layers = overlapLayers(set(['a']), 'seed');
    // The observation's marks sit within 24 units of the centre (360, 270).
    const obs = { x: 336, y: 246, width: 48, height: 48 };
    const covers = (id: string) => {
      const b = pathBounds(d(byId(layers, `region-${id}`)))!;
      return b.x <= obs.x && b.y <= obs.y && b.x + b.width >= obs.x + obs.width && b.y + b.height >= obs.y + obs.height;
    };
    expect([covers('a'), covers('b'), covers('c'), covers('d')]).toEqual([true, true, false, false]);
  });

  it('frames: a frame for each marked candidate only, each in its own place', () => {
    const ids = (s: CandidateSet) => elements(framesLayers(s, 'seed')).filter((e) => e.id.startsWith('frame-')).map((e) => e.id);
    expect(ids(set([]))).toEqual(['frame-b']);
    expect(ids(set(['a', 'e']))).toEqual(['frame-a', 'frame-b', 'frame-e']);
    // Marking another leaves the existing frames where they were.
    expect(byId(framesLayers(set(['a', 'e']), 'seed'), 'frame-b')).toEqual(byId(framesLayers(set([]), 'seed'), 'frame-b'));
  });

  it('marking one candidate is one small change, within the motion budget', () => {
    for (const [name, draw] of Object.entries(DRAWS)) {
      const before = composed(draw, set(['a'])).scene;
      const after = composed(draw, set(['a', 'c'])).scene;
      expect(changeProblems(before, after), name).toEqual([]);
      expect(changeMovers(before, after).length, name).toBeLessThanOrEqual(3);
    }
  });
});
