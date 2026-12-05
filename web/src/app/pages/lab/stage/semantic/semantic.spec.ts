import { ASKS, COMMITMENTS, Composed, PREDICATES, SceneElement, Statement, kit, lookupOf, representationProblems, spacingWarnings, validateScene } from '../../../../shared/visual';
import { changeMovers, changeProblems } from '../../../../shared/visual/motion/plan-motion';
import { readSource } from '../../../../shared/visual/testing/source-files';
import { audit } from '../../study/pass-c-audit';
import { ART_SETS, usePrepared } from '../prepared';
import { generatedScenarios } from '../scenarios';
import { composeStage } from '../stage';
import { Meaning, depictObserved, depictReading, drawable, undrawn } from './depict';
import { MEANINGS } from './meanings';

/**
 * Visual Lab (2026-12-01): scenes generated from meaning. Three situations, CS3's among them, given
 * as meaning only (meanings.ts), drawn by one set of rules (depict.ts), composed by the stage.
 */
describe('Lab: scenes generated from meaning', () => {
  const all = generatedScenarios();
  const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const draw = (s: (typeof all)[number], focus: string) => composeStage(s.spec, { shown: s.spec.possibilities.map((p) => p.id), focus }, s.words, 'alt');
  const box = { x: 0, y: 0, w: 400, h: 268 };
  const optionsOf = (m: Meaning) => Object.keys(m.readings);
  const named = (es: readonly SceneElement[]) => new Set(es.map((e) => e.id.replace(/-\d+$/, '')));

  it('takes the engine’s own contract: what happened, and each reading with it, is a well-formed representation', () => {
    for (const m of MEANINGS) {
      expect(representationProblems(m.rep), m.id).toEqual([]);
      for (const o of optionsOf(m)) {
        const r = m.readings[o];
        const rep = { ...m.rep, id: `${m.rep.id}.${o}`, elements: [...m.rep.elements, ...r.elements], statements: [...m.rep.statements, ...r.statements] };
        expect(representationProblems(rep), `${m.id} ${o}`).toEqual([]);
        // A reading only offers possibilities: nothing in it is held as established.
        expect(r.statements.every((s) => s.commitment === 'possible'), `${m.id} ${o}`).toBe(true);
      }
    }
  });

  for (const art of [undefined, ...ART_SETS.filter((s) => s.id === 'approved')])
    describe(art ? 'with the approved artwork' : 'with the drawn objects', () => {
      beforeAll(() => usePrepared(art));
      afterAll(() => usePrepared(undefined));

      for (const s of all)
        it(`${s.name}: every reading is a valid scene, with no spacing warnings, and looking at the next is one change within the motion budget`, () => {
          const ids = s.spec.possibilities.map((p) => p.id);
          for (const [k, id] of ids.entries()) {
            const c = draw(s, id);
            expect(validateScene(c.scene, lookupOf(c)), id).toEqual([]);
            expect(spacingWarnings(c.scene, lookupOf(c)), id).toEqual([]);
            if (k) {
              const before = draw(s, ids[k - 1]).scene;
              expect(changeProblems(before, c.scene), id).toEqual([]);
              expect(changeMovers(before, c.scene).length).toBeLessThanOrEqual(3);
            }
          }
        });
    });

  it('draws every statement it is given, what happened and each reading, and cites it', () => {
    for (const m of MEANINGS) {
      expect(undrawn(m.rep.statements.filter((s) => s.commitment !== 'possible'), depictObserved(m, box)), m.id).toEqual([]);
      for (const o of optionsOf(m)) expect(undrawn(m.readings[o].statements, depictReading(m, o, box)), `${m.id} ${o}`).toEqual([]);
    }
  });

  it('cites only the statements it draws from: what happened, its own; a reading, its own', () => {
    const ok = (ids: readonly string[], allowed: Set<string>) => ids.every((id) => allowed.has(id));
    for (const m of MEANINGS) {
      const observed = new Set(m.rep.statements.map((s) => s.id));
      for (const e of depictObserved(m, box)) expect(ok('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : [], observed), `${m.id} ${e.id}`).toBe(true);
      for (const o of optionsOf(m)) {
        const own = new Set([...m.readings[o].statements.map((s) => s.id), o]);
        for (const e of depictReading(m, o, box)) expect(ok('purpose' in e && e.purpose ? kit.citesOf(e.purpose) : [], own), `${m.id} ${o} ${e.id}`).toBe(true);
      }
    }
  });

  it('gives every reading its own scene: no two readings of a situation draw the same things', () => {
    for (const m of MEANINGS) {
      const scenes = optionsOf(m).map((o) => [...named(depictReading(m, o, box))].sort().join(' '));
      expect(new Set(scenes).size, m.id).toBe(scenes.length);
    }
  });

  it('keeps what happened the same, whichever reading is looked at', () => {
    for (const s of all) {
      const ids = s.spec.possibilities.map((p) => p.id);
      const observed = (id: string) => els(draw(s, id)).filter((e) => !ids.some((x) => e.id.startsWith(`${x}:`)) && !e.id.startsWith('mark'));
      for (const id of ids) expect(observed(id), `${s.id} ${id}`).toEqual(observed(ids[0]));
    }
  });

  it('never draws what an interpreter added: an inferred statement changes nothing', () => {
    const m = MEANINGS[2];
    const inferred: Statement = { id: 'i9', say: { p: 'holds', who: 'courier', what: 'box' }, commitment: 'inferred', basis: 'a guess' };
    const plus: Meaning = { ...m, readings: { ...m.readings, lost: { ...m.readings['lost'], statements: [...m.readings['lost'].statements, inferred] } } };
    expect(depictReading(plus, 'lost', box)).toEqual(depictReading(m, 'lost', box));
    // And what happened leaves out its own inferred statement (that the parcel is late).
    expect(m.rep.statements.some((s) => s.commitment === 'inferred')).toBe(true);
    expect(drawable(m.rep.statements.find((s) => s.commitment === 'inferred')!)).toBe(false);
  });

  it('draws a reading with nothing said as open: one dashed silhouette, nothing else', () => {
    for (const m of MEANINGS) {
      const open = depictReading(m, 'unnamed', box);
      expect(open.length, m.id).toBeGreaterThan(0);
      for (const e of open) expect(e.kind === 'shape' && e.style, `${m.id} ${e.id}`).toMatchObject({ dash: 'tentative' });
    }
  });

  it('meets a look it has no picture for with a plain stand-in, never a failure', () => {
    const m = MEANINGS[2];
    const door = depictReading(m, 'next_door', box).find((e) => e.id === 'door');
    expect(door?.kind === 'shape' && door.geometry.type).toBe('rect');
    const odd: Meaning = { ...m, readings: { ...m.readings, next_door: { ...m.readings['next_door'], looks: { door: 'lighthouse' } } } };
    expect(() => depictReading(odd, 'next_door', box)).not.toThrow();
  });

  it('names no domain: the generator passes the engine’s domain-word audit, so it can move into the engine', async () => {
    const src = await readSource('src/app/pages/lab/stage/semantic/depict.ts');
    // As rule 12d: the contract's own vocabulary is structure, and these plain words only in their plain sense.
    const vocabulary = new Set<string>([...COMMITMENTS, ...ASKS, ...Object.keys(PREDICATES), 'own', 'side', 'behind', 'above', 'within', 'front']);
    const plain = ['other', 'left', 'right', 'room', 'meeting', 'land'];
    expect(audit({ 'depict.ts': src }).filter((h) => !vocabulary.has(h.word) && !plain.includes(h.word)).map((h) => `${h.line} ${h.word} (${h.where}): ${h.text}`)).toEqual([]);
  });
});
