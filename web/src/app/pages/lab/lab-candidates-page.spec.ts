import { Layer, composeScene, kit, lookupOf, spacingWarnings, validateScene } from '../../shared/visual';
import { DIRECTIONS, candidateSources } from './lab-candidates-page';

/**
 * The CS3 prototypes (2026-11-30): every direction draws every source the page offers, CS3's six
 * scenarios with their own readings and the project example, as a valid composition with no
 * spacing warnings, whether nothing or everything is marked, and whichever reading is held first.
 */
describe('Lab: the CS3 visual prototypes', () => {
  const sources = candidateSources();

  it('draws CS3’s six scenarios and one example from outside psychology', () => {
    expect(sources.map((s) => s.theme)).toEqual(['cognitive', 'cognitive', 'cognitive', 'cognitive', 'cognitive', 'cognitive', 'action']);
  });

  for (const s of sources)
    it(`${s.name}: every direction is valid, with nothing marked and with everything marked`, () => {
      const named = s.candidates.filter((c) => !c.open);
      for (const held of named.map((c) => c.id))
        for (const consistent of [[], s.candidates.map((c) => c.id).filter((id) => id !== held)]) {
          const set: kit.CandidateSet = { observation: s.observation, candidates: s.candidates, consistent, held };
          for (const d of DIRECTIONS) {
            const c = composeScene({ id: `test.${d.id}`, version: 1, theme: s.theme, size: d.size, layers: d.draw(set, s.id) as Layer[], alt: 'alt' }, s.words);
            const where = `${d.id}, held ${held}, ${consistent.length} marked`;
            expect(validateScene(c.scene, lookupOf(c)), where).toEqual([]);
            expect(spacingWarnings(c.scene, lookupOf(c)), where).toEqual([]);
          }
        }
    });
});
