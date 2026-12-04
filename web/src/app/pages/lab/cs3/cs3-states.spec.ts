import { lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { parityCases } from '../lab-parity-cases';
import { CS3_COMPOSITION, cs3States } from './cs3-states';

// The R2 material for CS3 in place: every state of the six situations, under one composition name,
// in the parity harness (so the baselines and the SVG–canvas parity suite both reach them).
describe('Lab: CS3 states for review', () => {
  const states = cs3States();

  it('lists fifteen states for each of the six situations, each once', () => {
    expect(new Set(states.map((s) => s.situation)).size).toBe(6);
    expect(states).toHaveLength(6 * 15);
    expect(new Set(states.map((s) => s.key)).size).toBe(states.length);
  });

  it('draws every state as cs3.situation@1, valid, with no spacing warnings, and with a text alternative', () => {
    for (const s of states) {
      const c = s.composed();
      expect([c.scene.id, c.scene.version], s.key).toEqual([CS3_COMPOSITION.id, CS3_COMPOSITION.version]);
      expect(validateScene(c.scene, lookupOf(c)), s.key).toEqual([]);
      expect(spacingWarnings(c.scene, lookupOf(c)), s.key).toEqual([]);
      expect(c.text['alt']?.length, s.key).toBeGreaterThan(40);
    }
  });

  it('never puts the viewer’s own words in the picture', () => {
    const own = states.filter((s) => s.key.endsWith('.explore-own'));
    expect(own).toHaveLength(6);
    for (const s of own) expect(JSON.stringify(s.composed()), s.key).not.toContain('"own"');
  });

  it('is in the parity harness, as stills with their source', () => {
    const cases = parityCases().filter((c) => c.key.startsWith('cs3.'));
    expect(cases).toHaveLength(states.length);
    for (const c of cases) expect(c.source?.id, c.key).toBe(CS3_COMPOSITION.id);
  });
});
