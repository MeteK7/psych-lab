import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { STORIES } from './worlds-data';
import { LabWorldsPage } from './lab-worlds-page';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 experience prototypes (docs/cs3-experience-proposal.md §14): the Lab page walks both directions
 * from the first reading to the close; the adaptive rule asks for fewer stories when the person started
 * unsure; asking moves no story; and nothing is saved or sent.
 */
describe('Lab: CS3, two ways to experience it', () => {
  async function mount() {
    TestBed.configureTestingModule({
      imports: [LabWorldsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true } }],
    });
    const fixture = TestBed.createComponent(LabWorldsPage);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const act = async (el: HTMLElement) => {
      el.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const choose = async (sel: string, value: string) => {
      const s = q<HTMLSelectElement>(sel);
      s.value = value;
      s.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    /** The first moment: a reading and a certainty (the scale's radio at that number). */
    const begin = async (first: string, certainty: number) => {
      await act(q(`[data-worlds="first-${first}"]`));
      await act(root.querySelectorAll<HTMLInputElement>('app-rating-scale input[type="radio"]')[certainty]);
      await act(q('[data-worlds="next"]'));
    };
    return { root, q, act, choose, begin };
  }

  it('A: opening stories never changes what you can see, clues come after enough are open, and asking moves no story', async () => {
    const { root, q, act, begin } = await mount();
    const feared = STORIES.find((s) => s.feared)!.id;
    await begin(feared, 9);
    expect(q('[data-worlds="open-' + feared + '"]').textContent).toContain('your first reading');
    expect(root.querySelector('[data-worlds="clue-reread"]')).toBeNull();

    await act(q(`[data-worlds="open-${feared}"]`));
    await act(q('[data-worlds="open-busy"]'));
    expect(root.querySelector('[data-worlds="clue-reread"]')).toBeNull();
    expect(q('[data-worlds="alt"]').textContent).toContain(`Could be: “${STORIES.find((s) => s.id === 'busy')!.reading}”`);
    await act(q('[data-worlds="open-forgot"]'));
    expect(q('[data-worlds="same"]').textContent).toContain('these 3 looked exactly the same');
    expect(q<HTMLButtonElement>('[data-worlds="next"]').disabled).toBe(true);

    await act(q('[data-worlds="clue-online"]'));
    expect(q('[data-worlds="response"]').textContent).toContain('Nothing moved');
    await act(q('[data-worlds="clue-reread"]'));
    expect(q('[data-worlds="nudge"]')).toBeTruthy();
    await act(q('[data-worlds="clue-ask"]'));
    expect(q('[data-worlds="response"]').textContent).toContain('No story moves');
    expect(q('[data-worlds="ask-line"]').textContent).toContain('It may still not tell you everything');

    await act(q('[data-worlds="next"]'));
    await act(q('[data-worlds="find-leave"]'));
    expect(q('[data-worlds="bound"]')).toBeTruthy();
    await act(q('[data-worlds="next"]'));
    expect(q('[data-worlds="close-lines"]').textContent).toContain('You don’t know yet, on purpose.');
    expect(q('[data-worlds="close-lines"]').textContent).not.toContain('may well be right');
    // The second certainty rating is kept as CS3 has it.
    expect(root.querySelectorAll('app-rating-scale').length).toBe(1);
    TestBed.inject(HttpTestingController).verify();
  });

  it('A: someone who started unsure opens one other story before the clues come', async () => {
    const { root, q, act, begin } = await mount();
    await begin('busy', 2);
    await act(q('[data-worlds="open-busy"]'));
    await act(q('[data-worlds="open-forgot"]'));
    expect(root.querySelector('[data-worlds="clue-reread"]')).toBeTruthy();
  });

  it('C: picked signs are compared with other stories, asking is offered, and the close says a benign reading may be right', async () => {
    const { root, q, act, choose, begin } = await mount();
    await choose('[data-worlds="direction"]', 'if-true');
    await begin('busy', 7);
    await act(q('[data-worlds="sign-online"]'));
    await act(q('[data-worlds="compare-dont_want"]'));
    expect(root.querySelector('[data-worlds="overlap"]')).toBeNull();
    await act(q('[data-worlds="compare-forgot"]'));
    expect(q('[data-worlds="overlap"]').textContent).toContain('would show in every other story you compared too');
    expect(q('[data-worlds="compare"]').textContent).toContain('your reading');
    await act(q('[data-worlds="sign-swamped"]'));
    expect(q('[data-worlds="compare"]').textContent).toContain('Would show less, or not at all, in');
    await act(q('[data-worlds="ask"]'));
    expect(q('[data-worlds="replies"]')).toBeTruthy();
    await act(q('[data-worlds="next"]'));
    await act(q('[data-worlds="find-ask"]'));
    expect(root.querySelector('[data-worlds="bound"]')).toBeNull();
    await act(q('[data-worlds="next"]'));
    expect(q('[data-worlds="close-lines"]').textContent).toContain('Your reading may well be right.');
    TestBed.inject(HttpTestingController).verify();
  });

  it('starting again, or switching direction, forgets every answer', async () => {
    const { root, q, act, choose, begin } = await mount();
    await begin('busy', 7);
    await choose('[data-worlds="direction"]', 'if-true');
    expect(q('#worlds-step').textContent).toContain('The moment');
    expect(Array.from(root.querySelectorAll<HTMLInputElement>('input[name="worlds-first"]')).some((r) => r.checked)).toBe(false);
  });

  it('uses no store, service or request of its own: its answers live in the page only', async () => {
    const files = ['lab-worlds-page', 'worlds-state', 'worlds-sides', 'worlds-if-true', 'worlds-close', 'worlds-replies', 'worlds-data', 'worlds-figure'];
    const src = (await Promise.all(files.map((f) => readFile(`src/app/pages/lab/cs3/${f}.ts`, 'utf-8')))).join('\n') as string;
    expect(src).not.toMatch(/CsStore|ApiService|HttpClient|localStorage|sessionStorage|fetch\(|output</);
  });
});
