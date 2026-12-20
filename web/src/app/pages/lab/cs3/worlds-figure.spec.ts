import { Composed, SceneElement, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { CLUES, STORIES, clue, closingLines, inconclusive, nudge, othersNeeded, responseText, separates, alsoIn, strongest } from './worlds-data';
import { COULD, WorldsView, composeWorlds, seenSide, storyDrawing } from './worlds-figure';

/**
 * CS3 direction A, "Possible sides" (docs/cs3-experience-proposal.md §5, §6): every picture is valid;
 * what you can see is the same in every story; every story has the same weight; a clue that fits every
 * story moves nothing; asking moves no story. Plus the shared rules both directions follow.
 */
describe('Lab: CS3 possible sides', () => {
  const elements = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const layer = (c: Composed, id: string) => c.scene.layers.find((l) => l.id === id)!.elements;
  const views: WorldsView[] = [null, ...STORIES.map((s) => s.id)].flatMap((open) => [null, ...CLUES].map((c) => ({ open, clue: c })));

  it('draws every state as a valid picture with no spacing warnings', () => {
    const problems = views.flatMap((v) => {
      const c = composeWorlds(v);
      const where = `${v.open ?? 'closed'} / ${v.clue?.id ?? 'no clue'}`;
      return [...validateScene(c.scene, lookupOf(c)), ...spacingWarnings(c.scene, lookupOf(c))].map((p) => `${where}: ${p}`);
    });
    expect([...new Set(problems)]).toEqual([]);
  });

  it('keeps what you can see identical whichever story is open, with or without a clue', () => {
    for (const c of [null, ...CLUES]) {
      const seen = STORIES.map((s) => JSON.stringify(layer(composeWorlds({ open: s.id, clue: c }), 'seen')));
      expect(new Set(seen).size, c?.id ?? 'no clue').toBe(1);
      expect(seen[0]).toBe(JSON.stringify(seenSide(c)));
    }
  });

  it('draws every possible story with the same weight: one outline figure and three outline things', () => {
    for (const s of STORIES) {
      const els = storyDrawing(s);
      expect(els.length, s.id).toBe(4);
      for (const e of els) {
        if (e.kind === 'label') continue;
        expect(e.style.role, `${s.id} ${e.id}`).toBe('context');
        expect(e.style.material ?? 'line', `${s.id} ${e.id}`).toBe('line');
        expect(e.style, `${s.id} ${e.id}`).toEqual(COULD);
      }
    }
  });

  it('captions an open story as a possibility, never as what happened', () => {
    for (const s of STORIES) {
      const text = composeWorlds({ open: s.id, clue: null }).text;
      expect(text[`could-${s.id}`]).toBe(`Could be: ${s.reading}`);
      expect(Object.values(text).join(' ')).not.toMatch(/really|truth|actually happened|their side of the story/i);
    }
  });

  it('moves no place for a clue that fits every story, or for asking', () => {
    const places = (v: WorldsView) => JSON.stringify(layer(composeWorlds(v), 'places'));
    const still = places({ open: null, clue: null });
    for (const c of CLUES.filter((x) => inconclusive(x) || x.asks)) expect(places({ open: null, clue: c }), c.id).toBe(still);
    for (const c of CLUES.filter((x) => !inconclusive(x) && !x.asks)) expect(places({ open: null, clue: c }), c.id).not.toBe(still);
  });

  it('closes a story only where the clue rules it out, and keeps it in the picture', () => {
    const c = composeWorlds({ open: null, clue: clue('unread') });
    for (const s of STORIES) {
      const place = elements(c).find((e) => e.id === `place-${s.id}`)!;
      if (place.kind === 'label') throw new Error('a place is a form');
      expect(place.style.dash === 'intended', s.id).toBe(clue('unread').fits[s.id] === 'out');
    }
  });

  describe('the clue set (§5.1)', () => {
    it('has inconclusive clues people reach for, an informative one, one that rules out, and asking', () => {
      expect(CLUES.filter(inconclusive).length).toBeGreaterThanOrEqual(2);
      expect(CLUES.some((c) => strongest(c) === 'informative')).toBe(true);
      expect(CLUES.some((c) => strongest(c) === 'rules-out')).toBe(true);
      expect(CLUES.filter((c) => c.asks).length).toBe(1);
    });

    it('gives "rules out" only with a stated premise', () => {
      for (const c of CLUES.filter((x) => strongest(x) === 'rules-out')) expect(c.premise, c.id).toBeTruthy();
    });

    it('says what moved in words, and that nothing moved for an inconclusive clue', () => {
      expect(responseText(clue('online'))).toBe('Nothing moved: this fits every story alike.');
      expect(responseText(clue('ask'))).toContain('No story moves');
      expect(responseText(clue('unread'))).toContain('Closed');
    });
  });

  describe('adaptive rules (§8)', () => {
    it('asks for one other story when the person started unsure, two otherwise', () => {
      expect(othersNeeded(0)).toBe(1);
      expect(othersNeeded(3)).toBe(1);
      expect(othersNeeded(4)).toBe(2);
      expect(othersNeeded(10)).toBe(2);
    });

    it('nudges after two inconclusive clues in a row, and not otherwise', () => {
      expect(nudge(['reread', 'online'])).toBeTruthy();
      expect(nudge(['reread'])).toBeNull();
      expect(nudge(['reread', 'swamped'])).toBeNull();
    });

    it('never orders stories by whether they are feared', () => {
      const feared = STORIES.findIndex((s) => s.feared);
      expect(feared).toBeGreaterThan(0);
      expect(feared).toBeLessThan(STORIES.length - 1);
    });

    it('says "may well be right" only when the first reading isn’t the feared one', () => {
      const fearedId = STORIES.find((s) => s.feared)!.id;
      expect(closingLines('leave', fearedId)).toEqual(['You don’t know yet, on purpose.']);
      expect(closingLines('ask', 'busy')).toEqual(['You’ve chosen a way to find out.', 'Your reading may well be right.']);
    });
  });

  describe('direction C: expected signs (§12.5)', () => {
    it('shows that the signs people expect for the feared story show in other stories too', () => {
      expect(alsoIn(clue('group'), 'dont_want').length).toBeGreaterThanOrEqual(3);
      expect(separates(clue('group'), 'dont_want')).toBe(false);
    });

    it('finds the sign that tells a story apart', () => {
      expect(separates(clue('swamped'), 'busy')).toBe(true);
      expect(separates(clue('unread'), 'busy')).toBe(true);
    });
  });
});
