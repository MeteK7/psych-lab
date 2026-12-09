import { Composed, SceneElement, lookupOf, spacingWarnings, validateScene } from '../../../../shared/visual';
import { changeMovers, changeProblems } from '../../../../shared/visual/motion/plan-motion';
import { ART_USED } from '../../../../scenes/objects';
import { ART_SETS, usePrepared } from '../prepared';
import { generatedScenarios } from '../scenarios';
import { composeStage } from '../stage';
import { fidelity } from './fidelity';
import { depictObserved, depictReading } from './depict';
import { enteredScenario, exampleReplies, freeTextScenarios, liveScenarios } from './free-text';

/**
 * Milestone B (2026-12-01): free text through the whole pipeline, offline, on the twelve development
 * situations: valid scenes, fidelity to what each statement holds, the AI's suggestions kept apart,
 * and prepared artwork adding nothing unsaid.
 */
describe('Lab: free text to generated scenes', () => {
  const all = freeTextScenarios();
  // The first live run's own replies (live-b1, gemini-3.8-flash), held to the same checks as the fixtures.
  const live = liveScenarios();
  const els = (c: Composed): SceneElement[] => c.scene.layers.flatMap((l) => l.elements);
  const draw = (s: (typeof all)[number], focus: string) => composeStage(s.spec, { shown: s.spec.possibilities.map((p) => p.id), focus }, s.words, 'alt');
  const observedBox = { x: 34, y: 62, w: 420, h: 360 };
  const readingBox = { x: 516, y: 124, w: 400, h: 268 };

  it('runs all twelve situations', () => expect(all.map((s) => s.id.replace('free.', ''))).toEqual(['D006', 'D007', 'D008', 'D009', 'D010', 'D011', 'D012', 'D013', 'D014', 'D015', 'D016', 'D017']));

  for (const art of [undefined, ...ART_SETS.filter((s) => s.id === 'approved-derived')])
    describe(art ? 'with the approved artwork and the derived figure' : 'with the drawn objects', () => {
      beforeAll(() => usePrepared(art));
      afterAll(() => usePrepared(undefined));

      for (const s of [...all, ...live])
        it(`${s.id}: every reading is a valid scene, with no spacing warnings, within the motion budget, and faithful`, () => {
          const ids = s.spec.possibilities.map((p) => p.id);
          for (const [k, id] of ids.entries()) {
            const c = draw(s, id);
            expect(validateScene(c.scene, lookupOf(c)), id).toEqual([]);
            expect(spacingWarnings(c.scene, lookupOf(c)), id).toEqual([]);
            if (k) {
              expect(changeProblems(draw(s, ids[k - 1]).scene, c.scene), id).toEqual([]);
              expect(changeMovers(draw(s, ids[k - 1]).scene, c.scene).length).toBeLessThanOrEqual(3);
            }
          }
          expect(fidelity(s.meaning!, observedBox, readingBox)).toEqual([]);
        });
    });

  it('gives a person’s shape only to a presence that looks like one, and draws no place as an object’s picture', () => {
    // From the live run: the model's "fox" (a presence that looks like a fox) was drawn as a person, and
    // its "shop" (a place that looks like a box) as the parcel. Either is drawn as a named stand-in, or not at all.
    for (const s of [...all, ...live]) {
      const m = s.meaning!;
      const scenes = [depictObserved(m, observedBox), ...Object.keys(m.readings).map((id) => depictReading(m, id, readingBox))];
      for (const out of scenes) {
        const ids = new Set(out.map((e) => e.id));
        const els = [...m.rep.elements, ...Object.values(m.readings).flatMap((r) => r.elements)];
        for (const e of els) {
          const look = Object.values(m.readings).find((r) => r.looks?.[e.id])?.looks?.[e.id] ?? m.looks[e.id];
          const named = (e.kind === 'presence' && look !== undefined && look !== 'figure') || (e.kind === 'place' && ['box', 'laptop', 'bubble', 'card', 'handheld'].includes(look ?? ''));
          if (named && ids.has(e.id)) expect(ids.has(`${e.id}-name`), `${s.id}: ${e.id} (${e.kind}, ${look})`).toBe(true);
        }
      }
    }
  });

  it('shows the AI’s suggestions under their own note, and the text’s own options under the plain one', () => {
    for (const s of all)
      for (const p of s.spec.possibilities) {
        const origin = s.meaning!.readings[p.id].origin;
        expect(p.note, `${s.id} ${p.id}`).toBe(origin === 'ai-suggested' ? 'note-ai' : undefined);
        if (origin === 'ai-suggested') expect(s.words[p.id], p.id).toMatch(/\(AI suggestion\)$/);
      }
    // The note itself, on the stage, while one is looked at.
    const s = all[0];
    const ai = s.spec.possibilities.find((p) => p.note)!;
    expect(els(draw(s, ai.id)).find((e) => e.id === 'possible-note')).toMatchObject({ text: 'note-ai' });
  });

  it('keeps what happened the same whichever reading is looked at', () => {
    for (const s of all) {
      const ids = s.spec.possibilities.map((p) => p.id);
      const observed = (id: string) => els(draw(s, id)).filter((e) => !ids.some((x) => e.id.startsWith(`${x}:`)) && !e.id.startsWith('mark') && e.id !== 'possible-note');
      for (const id of ids) expect(observed(id), `${s.id} ${id}`).toEqual(observed(ids[0]));
    }
  });

  it('lets no prepared figure bring what wasn’t said: the walking figure’s bag never appears unsupported', () => {
    usePrepared(ART_SETS.find((x) => x.id === 'approved')!);
    try {
      // The parcel's "lost" reading: a courier walks; nobody carries a bag.
      const parcel = generatedScenarios().find((x) => x.id === 'meaning.parcel')!;
      ART_USED.length = 0;
      composeStage(parcel.spec, { shown: ['lost'], focus: 'lost' }, parcel.words, 'alt');
      expect(ART_USED.filter((u) => u.brings.includes('bag'))).toEqual([]);
      // CS3's "forgot" says nothing of a bag either: without the derived figure, the drawn walker is used.
      const cs3 = generatedScenarios().find((x) => x.id === 'meaning.no-reply')!;
      ART_USED.length = 0;
      composeStage(cs3.spec, { shown: ['forgot'], focus: 'forgot' }, cs3.words, 'alt');
      expect(ART_USED.some((u) => u.pose === 'walking')).toBe(false);
    } finally {
      usePrepared(undefined);
    }
  });

  it('runs a text entered in the Lab, its replies held to their schemas first', () => {
    expect(enteredScenario('', '{}').problems).toEqual(['Enter a text first.']);
    // A saved run record is taken whole: its own text, account and provenance.
    const fx = freeTextScenarios()[0].interpreted!;
    const record = { marker: fx.candidate.provenance.marker, text: fx.candidate.text, candidate: { ...fx.candidate, provenance: { ...fx.candidate.provenance, author: 'model', model: 'gemini-3.8-flash' } }, forms: JSON.parse(exampleReplies()).forms };
    const fromRecord = enteredScenario('', JSON.stringify(record));
    expect(fromRecord.problems).toEqual([]);
    expect(fromRecord.scenario!.interpreted!.grounded.provenance).toMatchObject({ author: 'model', model: 'gemini-3.8-flash' });
    expect(enteredScenario('A text.', 'not json').problems).toEqual(['The replies are not JSON.']);
    expect(enteredScenario('A text.', '{"candidate": {}, "forms": {}}').problems.length).toBeGreaterThan(0);
    const ok = enteredScenario('Mina has left three voicemails for her landlord about the broken heater. The flat is still cold, and he hasn’t called back.', exampleReplies());
    expect(ok.problems).toEqual([]);
    expect(ok.scenario!.source).toBe('entered');
    expect(ok.scenario!.interpreted!.grounded.provenance.author).toBe('fixture');
  });
});
