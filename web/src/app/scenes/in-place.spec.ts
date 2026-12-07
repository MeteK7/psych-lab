import { Composed, ESTABLISHED, SceneElement, kit, lookupOf, spacingWarnings, validateScene } from '../shared/visual';
import { ASKS, COMMITMENTS, PREDICATES } from '../shared/visual';
import { changeMovers, changeProblems } from '../shared/visual/motion/plan-motion';
// The Visual Lab's tools, in this spec only: the domain-word audit, and its prepared art (the composer
// must stay valid with it, since the Lab draws it so; CS3 itself draws with none, see cs3/situation.ts).
import { audit } from '../pages/lab/study/pass-c-audit';
import { ART_SETS, usePrepared } from '../pages/lab/stage/prepared';
import { InPlaceView, composeInPlace, depictEvent } from './in-place';
import { CS3_SCENES, MEETING_MOVED } from './cs3/meanings';
import { representationProblems } from '../shared/visual/representation/check';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 Stage 1a (2026-12-03): the in-place composition, held to what the plan promised for every
 * state of "Your manager moves your weekly meeting without saying why": valid and spaced, what
 * happened the same in every state, nothing about an explanation before exploring, each explanation
 * citing only its own statements, the viewer's step revealing nothing, and no domain in the code.
 */
for (const scene of CS3_SCENES)
describe(`Lab: CS3 in place, ${scene.id}`, () => {
  const m = scene.meaning;
  const FIND_STEPS = scene.steps;
  const readings = Object.keys(m.readings);
  const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const cites = (e: SceneElement): string[] => ('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : []);
  const draw = (view: InPlaceView) => composeInPlace(m, view, 'alt');
  const states: [string, InPlaceView][] = [
    ['event', { phase: 'event', shown: readings, focus: null }],
    ['explore, none looked at yet', { phase: 'explore', shown: readings, focus: null }],
    ['step, none chosen yet', { phase: 'step', shown: readings, focus: null }],
    ...readings.map((id): [string, InPlaceView] => [`explore ${id}`, { phase: 'explore', shown: readings, focus: id }]),
    ...Object.entries(FIND_STEPS).map(([id, reading]): [string, InPlaceView] => [`step ${id}`, { phase: 'step', shown: readings, focus: null, step: { id: `step-${id}`, reading } }]),
    ['close', { phase: 'close', shown: readings, focus: null }],
  ];
  const established = new Set(m.rep.statements.filter((s) => ESTABLISHED.includes(s.commitment)).map((s) => s.id));
  const eventIds = new Set(depictEvent(m).els.map((e) => e.id));

  for (const art of [undefined, ...ART_SETS.filter((s) => s.id === 'approved-derived')])
    describe(art ? 'with the approved artwork' : 'with the drawn objects', () => {
      beforeAll(() => usePrepared(art));
      afterAll(() => usePrepared(undefined));

      for (const [name, view] of states)
        it(`${name}: a valid scene with no spacing warnings`, () => {
          const c = draw(view);
          expect(validateScene(c.scene, lookupOf(c)), name).toEqual([]);
          expect(spacingWarnings(c.scene, lookupOf(c)), name).toEqual([]);
        });

      it('moves from one explanation to the next as one change, within the motion budget', () => {
        for (let k = 1; k < readings.length; k++) {
          const [a, b] = [draw({ phase: 'explore', shown: readings, focus: readings[k - 1] }), draw({ phase: 'explore', shown: readings, focus: readings[k] })];
          expect(changeProblems(a.scene, b.scene), readings[k]).toEqual([]);
          expect(changeMovers(a.scene, b.scene).length).toBeLessThanOrEqual(3);
        }
      });
    });

  it('keeps what happened the same in every state: the same elements, drawn the same', () => {
    const event = (c: Composed) => JSON.stringify(els(c).filter((e) => eventIds.has(e.id)).map((e) => ({ ...e, enter: undefined, exit: undefined })));
    const first = event(draw(states[0][1]));
    for (const [name, view] of states) expect(event(draw(view)), name).toBe(first);
  });

  it('draws what happened from what the text holds alone', () => {
    for (const e of depictEvent(m).els) for (const c of cites(e)) expect(established.has(c), `${e.id} cites ${c}`).toBe(true);
  });

  it('is a valid S12 representation, what happened with each explanation and each step joined to it', () => {
    expect(representationProblems(m.rep)).toEqual([]);
    for (const [id, r] of [...Object.entries(m.readings), ...Object.entries(FIND_STEPS)])
      expect(representationProblems({ ...m.rep, elements: [...m.rep.elements, ...r.elements], statements: [...m.rep.statements, ...r.statements] }), id).toEqual([]);
  });

  it('shows nothing of any explanation before exploring: no marks, no caption, no note, nothing around the event', () => {
    const ids = els(draw(states[0][1])).map((e) => e.id);
    expect(ids.filter((id) => id.startsWith('mark-') || id.includes(':') || id === 'possible-note')).toEqual([]);
    expect(ids.filter((id) => !eventIds.has(id))).toEqual(['around', 'around-edge', 'event', 'observed-heading', 'observed-caption']);
  });

  it('draws each explanation from its own statements only, around the event, and the open one as an open figure', () => {
    for (const id of readings) {
      const own = new Set([id, ...m.readings[id].statements.map((s) => s.id)]);
      const mine = els(draw({ phase: 'explore', shown: readings, focus: id })).filter((e) => e.id.startsWith(`${id}:`) && e.kind !== 'label');
      expect(mine.length, id).toBeGreaterThan(0);
      for (const e of mine) for (const c of cites(e)) expect(own.has(c), `${id}: ${e.id} cites ${c}`).toBe(true);
    }
  });

  it('gives every explanation the same mark, and draws no two the same', () => {
    const marks = (c: Composed) => els(c).filter((e) => e.id.startsWith('mark-') && e.id !== 'mark-ring');
    const looks = readings.map((id) => JSON.stringify(marks(draw({ phase: 'explore', shown: readings, focus: id })).map((e) => ({ ...e, id: '', purpose: undefined }))));
    expect(new Set(looks).size).toBe(1);
    // Compared as drawn (shapes and styles, not names): two readings are drawn alike only where the scene
    // says so, because telling them apart would mean drawing a mind; and those are.
    const strip = (e: SceneElement) => JSON.stringify({ ...e, id: '', purpose: undefined, enter: undefined, exit: undefined, names: undefined });
    const drawn = Object.fromEntries(readings.map((id) => [id, els(draw({ phase: 'explore', shown: readings, focus: id })).filter((e) => e.id.startsWith(`${id}:`) && e.kind !== 'label').map(strip).sort().join()]));
    const alike = scene.alike ?? [];
    for (const [a, b] of alike) expect(drawn[a], `${a} and ${b} are listed as alike`).toBe(drawn[b]);
    expect(new Set(Object.values(drawn)).size).toBe(readings.length - alike.length);
  });

  it('draws the viewer’s own step at their side, and reveals nothing: no explanation drawn, no mark singled out', () => {
    for (const [id, reading] of Object.entries(FIND_STEPS)) {
      const c = draw({ phase: 'step', shown: readings, focus: 'slot', step: { id: `step-${id}`, reading } });
      const ids = els(c).map((e) => e.id);
      expect(ids.filter((x) => readings.some((r) => x.startsWith(`${r}:`)) || x === 'mark-ring'), id).toEqual([]);
      const own = new Set([`step-${id}`, ...reading.statements.map((s) => s.id)]);
      for (const e of els(c).filter((x) => x.id.startsWith(`step-${id}:`))) for (const cc of cites(e)) expect(own.has(cc), `${id}: ${e.id}`).toBe(true);
    }
  });

  it('never draws a possible person like the people who are there: every figure an explanation adds is open', () => {
    for (const id of readings) {
      const added = els(draw({ phase: 'explore', shown: readings, focus: id })).filter((e) => e.id.startsWith(`${id}:`) && e.kind !== 'label' && 'style' in e);
      for (const e of added) expect((e as { style: { material?: string } }).style.material, `${id}: ${e.id}`).toBeUndefined();
    }
  });

  it('closes quietly: what happened, the marks all equal, nothing else', () => {
    const ids = els(draw(states[states.length - 1][1])).map((e) => e.id);
    expect(ids.filter((id) => id.includes(':') || id === 'mark-ring')).toEqual([]);
  });

  it('names no domain: the composition passes the engine’s domain-word audit', async () => {
    const src = (await readFile('src/app/scenes/in-place.ts', 'utf-8')) as string;
    const vocabulary = new Set<string>([...COMMITMENTS, ...ASKS, ...Object.keys(PREDICATES), 'own', 'side', 'behind', 'above', 'within', 'front']);
    const plain = ['other', 'left', 'right', 'room', 'meeting', 'land'];
    expect(audit({ 'in-place.ts': src }).filter((h) => !vocabulary.has(h.word) && !plain.includes(h.word)).map((h) => `${h.line} ${h.word} (${h.where}): ${h.text}`)).toEqual([]);
  });
});

describe('Lab: CS3 in place, the moved meeting', () => {
  it('lifts the moved thing out of order: neither earlier nor later', () => {
    const lifted = depictEvent(MEETING_MOVED).els.find((e) => e.id === 'meeting-shape');
    expect(lifted && 'purpose' in lifted && lifted.purpose?.why).toMatch(/not put earlier or later/);
  });
});
