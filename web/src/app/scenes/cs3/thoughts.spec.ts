import { CS_NOT_ENOUGH_V5 } from '../../../content/cs-not-enough-v5';
import { Composed, SceneElement, lookupOf, spacingWarnings, validateScene } from '../../shared/visual';
import { IN_PLACE_FRAME, THOUGHT, depictEvent } from '../in-place';
import { OPEN_READING, OWN_ADDED, OWN_FIRST } from './facets';
import { CS3_SCENES } from './meanings';
import { CS3_COMPOSITION, CS3_THOUGHTS_COMPOSITION, situationPicture } from './situation';

/**
 * CS3 v6 in the Lab (docs/cs3-v6-plan.md, amendment 1): readings held as thoughts beside "You". Each is
 * the same small thought; none is drawn larger or more prominent; all stay outside "What happened",
 * which never changes; and the person's own words never reach the picture. Without the `thoughts`
 * facet, the picture is `cs3.situation@1`, exactly as before.
 */
describe('CS3 picture: thoughts beside "You"', () => {
  const elements = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const thoughtEls = (c: Composed) => elements(c).filter((e) => e.id.startsWith('thought-'));
  /** Everything but the thoughts, the marks they replace and the note under the picture. */
  const rest = (c: Composed) => elements(c).filter((e) => !/^(thought-|mark-|possible-note)/.test(e.id));
  const rectOf = (e: SceneElement) => (e as { geometry: { x: number; y: number; width: number; height: number } }).geometry;
  const circleOf = (e: SceneElement) => (e as { geometry: { cx: number; cy: number; r: number } }).geometry;
  const readingsOf = (id: string) => CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === id)!.readings.map((r) => r.id);

  it('draws exactly as cs3.situation@1 without the facet', () => {
    for (const sc of CS3_SCENES)
      for (const phase of ['event', 'explore', 'step', 'close']) {
        const plain = situationPicture({ situation: sc.id, phase })!;
        expect(situationPicture({ situation: sc.id, phase, thoughts: undefined }), `${sc.id} ${phase}`).toEqual(plain);
        expect(situationPicture({ situation: sc.id, phase, thoughts: '' }), `${sc.id} ${phase}`).toEqual(plain);
        expect([plain.scene.id, plain.scene.version]).toEqual([CS3_COMPOSITION.id, CS3_COMPOSITION.version]);
        expect(thoughtEls(plain)).toEqual([]);
      }
  });

  for (const sc of CS3_SCENES) {
    const ids = readingsOf(sc.id);
    const all = [ids[1], ...ids.filter((id) => id !== ids[1]), OPEN_READING];
    const sets: { label: string; own: string; thoughts: string[] }[] = [
      { label: 'none', own: 'none', thoughts: [] },
      { label: 'the first only', own: 'none', thoughts: [ids[1]] },
      ...ids.slice(2).map((id) => ({ label: `the first and ${id}`, own: 'none', thoughts: [ids[1], id] })),
      { label: 'every reading and the open one', own: 'none', thoughts: all },
      { label: 'their own first, every reading, their own added and the open one', own: 'both', thoughts: [OWN_FIRST, ...ids, OWN_ADDED, OPEN_READING] },
    ];

    for (const phase of ['event', 'explore', 'close'])
      it(`${sc.id}, ${phase}: "What happened" and its frame are identical whichever readings are held`, () => {
        const base = rest(situationPicture({ situation: sc.id, phase })!);
        for (const s of sets) {
          const c = situationPicture({ situation: sc.id, phase, own: s.own, thoughts: s.thoughts.join(',') })!;
          expect(c, s.label).not.toBeNull();
          expect(rest(c), s.label).toEqual(base);
          // Each reading held is one thought; with any held, the composition says so.
          expect(thoughtEls(c).filter((e) => e.kind === 'shape' && /^thought-[a-z_]+$/.test(e.id)).length, s.label).toBe(s.thoughts.length);
          if (s.thoughts.length) expect([c.scene.id, c.scene.version]).toEqual([CS3_THOUGHTS_COMPOSITION.id, CS3_THOUGHTS_COMPOSITION.version]);
        }
      });

    it(`${sc.id}: every thought is the same size and weight, outside "What happened", apart from the others and inside the frame`, () => {
      const c = situationPicture({ situation: sc.id, phase: 'explore', own: 'both', thoughts: [OWN_FIRST, ...ids, OWN_ADDED, OPEN_READING].join(',') })!;
      const held = [OWN_FIRST, ...ids, OWN_ADDED, OPEN_READING];
      const event = depictEvent(sc.meaning).event;
      const boxes = held.map((id) => elements(c).find((e) => e.id === `thought-${id}`)!);
      const shapes = held.map((id) =>
        thoughtEls(c)
          .filter((e) => e.id === `thought-${id}` || e.id.startsWith(`thought-${id}-`))
          .map((e) => ({ kind: e.kind, part: e.id.slice(`thought-${id}`.length), style: (e as { style?: unknown }).style, tone: (e as { tone?: string }).tone, width: (e as { width?: number }).width })),
      );
      // The same parts, styles, tones and text widths for every thought: none more prominent than another.
      for (const s of shapes) expect(s).toEqual(shapes[0]);
      for (const b of boxes) {
        const g = rectOf(b);
        expect([g.width, g.height]).toEqual([THOUGHT.w, THOUGHT.h]);
        // Outside what happened, and inside the picture's frame.
        const apart = g.x + g.width <= event.x || g.x >= event.x + event.w || g.y + g.height <= event.y || g.y >= event.y + event.h;
        expect(apart, b.id).toBe(true);
        expect(g.x >= 0 && g.y >= 0 && g.x + g.width <= IN_PLACE_FRAME.width && g.y + g.height <= IN_PLACE_FRAME.height, b.id).toBe(true);
      }
      // The two dots of each thought, the same sizes, also outside what happened.
      for (const id of held) {
        const dots = [`thought-${id}-near`, `thought-${id}-far`].map((d) => circleOf(elements(c).find((e) => e.id === d)!));
        expect(dots.map((d) => d.r)).toEqual([3.5, 2]);
        for (const d of dots) expect(d.cx + d.r <= event.x || d.cx - d.r >= event.x + event.w || d.cy + d.r <= event.y || d.cy - d.r >= event.y + event.h, id).toBe(true);
      }
      // No two thoughts overlap.
      const gs = boxes.map(rectOf);
      for (let i = 0; i < gs.length; i++)
        for (let j = i + 1; j < gs.length; j++) {
          const [a, b] = [gs[i], gs[j]];
          expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${held[i]} ${held[j]}`).toBe(true);
        }
    });

    it(`${sc.id}: holding one more reading never moves the others, and the first sits nearest "You"`, () => {
      const at = (thoughts: string[]) => {
        const c = situationPicture({ situation: sc.id, phase: 'explore', thoughts: thoughts.join(',') })!;
        return Object.fromEntries(thoughts.map((id) => [id, rectOf(elements(c).find((e) => e.id === `thought-${id}`)!)]));
      };
      const first = ids[2];
      const two = at([first, ids[0]]);
      const three = at([first, ids[0], ids[4]]);
      expect(three[first]).toEqual(two[first]);
      expect(three[ids[0]]).toEqual(two[ids[0]]);
      const viewer = depictEvent(sc.meaning).at.get(sc.meaning.rep.elements.find((e) => e.own)!.id)!;
      const away = (g: { x: number; y: number; width: number; height: number }) => Math.hypot(g.x + g.width / 2 - (viewer.x + viewer.w / 2), g.y + g.height / 2 - (viewer.y + 14));
      for (const id of [ids[0], ids[4]]) expect(away(three[first])).toBeLessThanOrEqual(away(three[id]));
    });

    it(`${sc.id}: every picture with thoughts is valid, with no labels too close to what they don't name`, () => {
      for (const phase of ['event', 'explore', 'close']) {
        const c = situationPicture({ situation: sc.id, phase, own: 'both', thoughts: [OWN_FIRST, ...ids, OWN_ADDED, OPEN_READING].join(',') })!;
        expect(validateScene(c.scene, lookupOf(c)), phase).toEqual([]);
        expect(spacingWarnings(c.scene, lookupOf(c)), phase).toEqual([]);
      }
    });
  }

  it('takes closed words only: an unknown, repeated or unoffered reading draws nothing', () => {
    const sc = CS3_SCENES[1];
    const [a, b] = readingsOf(sc.id);
    expect(situationPicture({ situation: sc.id, phase: 'explore', thoughts: 'They hate me' })).toBeNull();
    expect(situationPicture({ situation: sc.id, phase: 'explore', thoughts: `${a},${a}` })).toBeNull();
    expect(situationPicture({ situation: sc.id, phase: 'explore', thoughts: `${a},nope,${b}` })).toBeNull();
    // The person's own readings only as the `own` facet offers them.
    expect(situationPicture({ situation: sc.id, phase: 'explore', own: 'none', thoughts: OWN_FIRST })).toBeNull();
    expect(situationPicture({ situation: sc.id, phase: 'explore', own: 'first', thoughts: OWN_ADDED })).toBeNull();
  });

  it('names the person’s own readings by the caption only, and says what the thoughts are in its text alternative', () => {
    const sc = CS3_SCENES[1];
    const c = situationPicture({ situation: sc.id, phase: 'explore', own: 'both', thoughts: `${OWN_FIRST},${OWN_ADDED}` })!;
    const words = elements(c).filter((e) => e.kind === 'label' && e.id.startsWith('thought-')).map((e) => c.text[(e as { text: string }).text]);
    expect(words).toEqual([CS_NOT_ENOUGH_V5.scene.own_caption, CS_NOT_ENOUGH_V5.scene.own_caption]);
    const v6 = { thoughts: 'Beside you: {list}.' };
    const said = situationPicture({ situation: sc.id, phase: 'close', thoughts: 'busy,forgot' }, { alt: { ...CS_NOT_ENOUGH_V5.scene.alt, ...v6 } })!;
    expect(said.text['alt']).toContain(`Beside you: “${sc.meaning.words['busy']}”, “${sc.meaning.words['forgot']}”.`);
  });

  it('draws the picture’s words in another language when given them, and nothing of the original', () => {
    const sc = CS3_SCENES[1];
    const words = { heading: 'Ne oldu', observed: 'Bir arkadaşın cevap vermedi.', busy: 'Şu sıralar çok meşgul.', 'el.own': 'Sen' };
    const c = situationPicture({ situation: sc.id, phase: 'event', thoughts: 'busy' }, { words })!;
    const shown = elements(c).filter((e) => e.kind === 'label').map((e) => c.text[(e as { text: string }).text]);
    expect(shown).toEqual(expect.arrayContaining(['Ne oldu', 'Bir arkadaşın cevap vermedi.', 'Şu sıralar çok meşgul.', 'Sen']));
    expect(shown).not.toContain(sc.meaning.words['busy']);
  });
});
