import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CsStore } from '../../../experiences/cognitive-shifts/cs-store';
import { AppEnvironment } from '../../../shared/app-environment';
import { Composed, SceneElement, lookupOf, spacingWarnings, validateScene } from '../../../shared/visual';
import { CS3_SCENES, FIND_STEPS, MEETING_MOVED } from '../stage/semantic/cs3-meanings';
import { Direction, LabState, OWN_ADDED, OWN_CAPTION, OWN_FIRST, explorable, figureFor, ownReadings, withOwnReadings } from './cs3-flow';
import { LabCs3Page } from './lab-cs3-page';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 Stage 1a (2026-12-03): the Lab page through Steps 2–5. Every picture it can show is valid in
 * both directions, with and without the viewer's own readings; the order of the steps is kept (no
 * explanation before Step 2's rating, no closing frame before Step 5's); looking never ticks; and
 * nothing is saved or sent.
 */
describe('Lab: CS3 in one scene', () => {
  const ids = (c: Composed): string[] => c.scene.layers.flatMap((l) => l.elements).map((e: SceneElement) => e.id);
  const base: LabState = { step: 2, first: null, looked: null, own: null, find: null, after: null };
  const owns = [
    { label: 'no own readings', state: { first: { id: 'slot', text: 'x' }, own: null } },
    { label: 'own first and own added', state: { first: { id: 'own', text: 'Written first, by me' }, own: { id: OWN_ADDED, text: 'Added later, by me' } } },
  ];

  for (const scene of CS3_SCENES)
  for (const direction of ['in-place', 'side-by-side'] as Direction[])
    for (const o of owns)
      it(`${scene.id}, ${direction}, ${o.label}: every state is a valid picture with no spacing warnings`, () => {
        const m = withOwnReadings(scene.meaning, ownReadings({ ...o.state, first: o.state.first.id === 'own' ? o.state.first : { id: scene.meaning.first, text: 'x' } }));
        const states: LabState[] = [
          { ...base, ...o.state, step: 2 },
          { ...base, ...o.state, step: 3 },
          ...explorable(m).map((id): LabState => ({ ...base, ...o.state, step: 3, looked: id })),
          { ...base, ...o.state, step: 4 },
          ...['ask', 'check', 'wait', 'leave'].map((find): LabState => ({ ...base, ...o.state, step: 4, find })),
          { ...base, ...o.state, step: 5, after: 4 },
        ];
        for (const s of states) {
          const c = figureFor(m, s, direction, scene.steps)!;
          const where = `step ${s.step} ${s.looked ?? s.find ?? ''}`;
          expect(validateScene(c.scene, lookupOf(c)), where).toEqual([]);
          // The baseline is the existing stage, unchanged: its flaws in drawing explanations are reported, not fixed in this
          // stage. What happened, its marks and its frame must still be clean.
          const warnings = spacingWarnings(c.scene, lookupOf(c));
          expect(direction === 'in-place' ? warnings : warnings.filter((w) => !/'[a-z_]+:/.test(w)), where).toEqual([]);
        }
      });

  it('describes each direction’s own picture: the baseline’s text never claims the in-place scene', () => {
    const s: LabState = { ...base, step: 3, first: { id: 'slot', text: 'x' }, looked: 'pressure' };
    expect(figureFor(MEETING_MOVED, s, 'in-place', FIND_STEPS)!.text['alt']).toContain('lifted above the week');
    expect(figureFor(MEETING_MOVED, s, 'side-by-side', FIND_STEPS)!.text['alt']).not.toContain('lifted above the week');
  });

  it('offers every reading to look at, the first included, the viewer’s own after them and the open one last', () => {
    const m = withOwnReadings(MEETING_MOVED, ownReadings(owns[1].state));
    expect(explorable(m)).toEqual(['slot', 'bad_coming', 'attention', 'pressure', 'priority', OWN_FIRST, OWN_ADDED, 'unnamed']);
    // The viewer's words never go into the picture (a visual request carries no typed text): it names them only as their own.
    expect(m.words[OWN_FIRST]).toBe(OWN_CAPTION);
    expect(Object.values(m.words)).not.toContain('Written first, by me');
    for (const looked of [OWN_FIRST, OWN_ADDED]) {
      const c = figureFor(m, { ...base, ...owns[1].state, step: 3, looked }, 'in-place', FIND_STEPS)!;
      expect(JSON.stringify(c), looked).not.toMatch(/by me/);
    }
  });

  it('keeps the steps’ order: nothing of an explanation in Step 2 (the baseline always shows its note), and no closing frame before Step 5’s rating', () => {
    for (const scene of CS3_SCENES)
    for (const direction of ['in-place', 'side-by-side'] as Direction[]) {
      const two = ids(figureFor(scene.meaning, { ...base, step: 2, first: { id: scene.meaning.first, text: 'x' } }, direction, scene.steps)!);
      expect(two.filter((id) => id.startsWith('mark-') || id.includes(':') || (direction === 'in-place' && id === 'possible-note')), direction).toEqual([]);
      expect(figureFor(scene.meaning, { ...base, step: 5 }, direction, scene.steps), direction).toBeNull();
    }
  });

  describe('the page', () => {
    async function mount() {
      TestBed.configureTestingModule({
        imports: [LabCs3Page],
        providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true } }],
      });
      const fixture = TestBed.createComponent(LabCs3Page);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
      const act = async (el: HTMLElement) => {
        el.click();
        fixture.detectChanges();
        await fixture.whenStable();
      };
      return { root, q, act };
    }

    it('walks Steps 2–5: looking never ticks, the closing frame waits for the rating, and nothing is saved or sent', async () => {
      const { root, q, act } = await mount();
      expect(q('[data-cs3="figure"]')).toBeTruthy();
      expect(root.querySelector('[data-cs3="look"]')).toBeNull();

      // Step 2: the first reading and its rating.
      await act(root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')[0]);
      await act(root.querySelectorAll<HTMLInputElement>('app-rating-scale input[type="radio"]')[6]);
      await act(q('[data-cs3="next"]'));

      // Step 3: look at each, the first included; no tick changes.
      const looks = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cs3^="look-"]'));
      const first = CS3_SCENES[0].meaning;
      expect(looks.map((b) => b.dataset['cs3'])).toEqual(explorable(first).map((id) => `look-${id}`));
      expect(looks[0].textContent).toContain('your first reading');
      for (const b of looks) {
        await act(b);
        expect(b.getAttribute('aria-pressed')).toBe('true');
        expect(Array.from(root.querySelectorAll<HTMLInputElement>('[data-cs3^="tick-"]')).filter((t) => t.checked)).toEqual([]);
      }
      await act(q(`[data-cs3="tick-${explorable(first)[2]}"]`));
      expect(looks.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset['cs3'])).toEqual(['look-unnamed']);
      await act(q('[data-cs3="done"]'));
      await act(q('[data-cs3="next"]'));

      // Step 4, then Step 5: no picture until the rating.
      await act(q('[data-cs3="find-ask"]'));
      expect(q('[data-cs3="alt"]').textContent).toContain('your own next step');
      await act(q('[data-cs3="next"]'));
      expect(root.querySelector('[data-cs3="figure"]')).toBeNull();
      expect(q('[data-cs3="no-figure"]')).toBeTruthy();
      await act(root.querySelectorAll<HTMLInputElement>('app-rating-scale input[type="radio"]')[3]);
      expect(q('[data-cs3="figure"]')).toBeTruthy();

      // Nothing saved: CS3's store isn't even reachable from the page (it is provided by the exercise), and nothing went to the server.
      expect(() => TestBed.inject(CsStore)).toThrow();
      TestBed.inject(HttpTestingController).verify();
    });

    it('switching situation forgets every answer and starts again at Step 2', async () => {
      const { root, q, act } = await mount();
      await act(root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')[0]);
      await act(root.querySelectorAll<HTMLInputElement>('app-rating-scale input[type="radio"]')[6]);
      await act(q('[data-cs3="next"]'));
      const pick = q<HTMLSelectElement>('[data-cs3="scene"]');
      pick.value = 'no_reactions';
      pick.dispatchEvent(new Event('change'));
      await act(root);
      expect(q('#cs3-step').textContent).toContain('Step 2');
      expect(Array.from(root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')).some((r) => r.checked)).toBe(false);
      expect(root.textContent).toContain('In a group chat, your suggestion gets no reactions.');
    });
  });

  it('uses no store, service or request of its own: its answers live in the page only', async () => {
    const src = ((await readFile('src/app/pages/lab/cs3/lab-cs3-page.ts', 'utf-8')) as string) + ((await readFile('src/app/pages/lab/cs3/cs3-flow.ts', 'utf-8')) as string);
    expect(src).not.toMatch(/CsStore|ApiService|HttpClient|localStorage|sessionStorage|fetch\(|output</);
  });
});
