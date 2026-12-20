import { CS_NOT_ENOUGH_V5 } from '../../../content/cs-not-enough-v5';
// The Visual Lab's prepared art, in this spec only: CS3 must draw the same with or without it loaded.
import { ART_SETS, usePrepared } from '../../pages/lab/stage/prepared';
import { PREPARED } from '../objects';
import { OPEN_READING, OWN_ADDED, OWN_FIRST, ownFacet } from './facets';
import { CS3_SCENES } from './meanings';
import { CS3_COMPOSITION, explorable, situationPicture, withOwnReadings } from './situation';
import { Cs3SceneSource } from './source';

/**
 * CS3's picture (Phase B): one composition for CS3's six situations, asked for in closed words only,
 * drawn with drawn figures only, and with every word it shows from CS3's content.
 */
describe('CS3 picture: cs3.situation', () => {
  it('has a scene for each of CS3’s situations, in CS3’s order', () => {
    expect(CS3_SCENES.map((s) => s.id)).toEqual(CS_NOT_ENOUGH_V5.situation.scenarios.map((s) => s.id));
  });

  it('offers every reading to look at in CS3’s order, the person’s own after them and “something else” last (the order CS3’s buttons use)', () => {
    for (const sc of CS3_SCENES) {
      const ids = CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === sc.id)!.readings.map((r) => r.id);
      expect(explorable(sc.meaning), sc.id).toEqual([...ids, OPEN_READING]);
      const own = withOwnReadings(sc.meaning, [{ id: OWN_FIRST }, { id: OWN_ADDED }]);
      expect(explorable(own), sc.id).toEqual([...ids, OWN_FIRST, OWN_ADDED, OPEN_READING]);
      expect([own.words[OWN_FIRST], own.words[OWN_ADDED]]).toEqual([CS_NOT_ENOUGH_V5.scene.own_caption, CS_NOT_ENOUGH_V5.scene.own_caption]);
    }
  });

  it('names the people in what happened with the content’s words', () => {
    for (const sc of CS3_SCENES)
      for (const [key, word] of Object.entries(sc.meaning.words).filter(([k]) => k.startsWith('el.')))
        expect(CS_NOT_ENOUGH_V5.scene.names[key.slice(3)], `${sc.id} ${key}`).toBe(word);
  });

  it('draws every phase as cs3.situation@1, with its text alternative', () => {
    for (const sc of CS3_SCENES)
      for (const phase of ['event', 'explore', 'step', 'close']) {
        const c = situationPicture({ situation: sc.id, phase })!;
        expect([c.scene.id, c.scene.version], `${sc.id} ${phase}`).toEqual([CS3_COMPOSITION.id, CS3_COMPOSITION.version]);
        expect(c.text['alt'], `${sc.id} ${phase}`).toContain(sc.meaning.words['observed']);
      }
  });

  it('shows nothing for what it doesn’t know, and never guesses a reading or a step', () => {
    expect(situationPicture({ situation: 'own', phase: 'event' })).toBeNull();
    expect(situationPicture({ situation: 'no_reply', phase: 'later' })).toBeNull();
    expect(situationPicture({ situation: 'no_reply', phase: 'explore', own: 'several' })).toBeNull();
    const none = JSON.stringify(situationPicture({ situation: 'no_reply', phase: 'explore' }));
    expect(JSON.stringify(situationPicture({ situation: 'no_reply', phase: 'explore', look: 'not-a-reading' }))).toBe(none);
    expect(JSON.stringify(situationPicture({ situation: 'no_reply', phase: 'explore', look: OWN_ADDED }))).toBe(none); // no own reading added
    const noStep = JSON.stringify(situationPicture({ situation: 'no_reply', phase: 'step' }));
    expect(JSON.stringify(situationPicture({ situation: 'no_reply', phase: 'step', find: 'toString' }))).toBe(noStep);
  });

  it('says which own readings there are in closed words', () => {
    expect([ownFacet(false, false), ownFacet(true, false), ownFacet(false, true), ownFacet(true, true)]).toEqual(['none', 'first', 'added', 'both']);
  });

  it('draws with drawn figures only, even after the Visual Lab has loaded its prepared art, and leaves the Lab’s art as it was', () => {
    const facets = { situation: 'no_reactions', phase: 'explore', look: 'agree' };
    const drawn = JSON.stringify(situationPicture(facets));
    usePrepared(ART_SETS.find((s) => s.id === 'approved-derived'));
    try {
      const loaded = Object.keys(PREPARED);
      expect(loaded.length).toBeGreaterThan(0);
      expect(JSON.stringify(situationPicture(facets))).toBe(drawn);
      expect(Object.keys(PREPARED)).toEqual(loaded);
    } finally {
      usePrepared(undefined);
    }
  });

  describe('its visual source', () => {
    it('answers CS3’s request with the picture and its text alternative, and says what it drew', async () => {
      const source = new Cs3SceneSource();
      expect(source.id).toBe('scene:cs3.situation');
      const visual = await source.resolve({ scene: 'cs3.situation', facets: { situation: 'meeting_moved', phase: 'event' } });
      expect(visual.kind).toBe('component');
      expect(visual.kind === 'component' && visual.alt).toMatch(/^What happened, in the middle: Your manager moves/);
      expect(source.id).toBe('scene:cs3.situation@1;theme:cognitive@2');
    });

    it('starts loading the picture as soon as CS3 opens, so a quick person still has it drawn and recorded', async () => {
      // A fresh copy of the module, as when CS3 first opens: nothing is loading until a source is made.
      vi.resetModules();
      const fresh = await import('./source');
      expect(fresh.pictureRequested()).toBe(false);
      new fresh.Cs3SceneSource();
      expect(fresh.pictureRequested()).toBe(true); // before any request: the chunk loads while Step 1 is answered
      vi.resetModules();
      // And the first request is drawn, with its version in the id.
      const source = new Cs3SceneSource();
      await source.resolve({ scene: 'cs3.situation', facets: { situation: 'no_hello', phase: 'event' } });
      expect(source.id).toBe('scene:cs3.situation@1;theme:cognitive@2');
    });

    it('shows nothing for any other request, and then names only the scene', async () => {
      const source = new Cs3SceneSource();
      expect((await source.resolve({ scene: 'mcii.contrast' })).kind).toBe('none');
      expect((await source.resolve({ scene: 'cs3.situation', facets: { situation: 'own', phase: 'event' } })).kind).toBe('none');
      expect(source.id).toBe('scene:cs3.situation');
    });
  });
});
