import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { CASES } from './cases';
import { IDIOMS, PackId, SHOWN_CORPUS, ShownDirection, isRefusedDirection, shownDirections } from './figures';
import { StudyMatchPage, figureSet } from './match-page';
import { StudyPage } from './study-page';
import { UNSEEN } from './unseen';

/**
 * STUDY CODE (2026-11-29): a refused figure is shown as refused, and no page fails to open. Today
 * every corpus figure is drawn, so the checks give the pages refusals of their own.
 */
describe('the study pages show a refusal instead of failing', () => {
  /** Every corpus case refused in every idiom, as a check's stand-in. */
  const refusedCorpus = (): ShownDirection[] =>
    CASES.flatMap((c) => IDIOMS.map((idiom) => ({ case: c, idiom, refusal: { caseId: c.id, idiom, tried: [{ pattern: 'test', lacks: ['a reason given by this check'] }] } })));

  const render = <T>(page: Type<T>, corpus: (pack: PackId) => ShownDirection[]) => {
    TestBed.configureTestingModule({
      imports: [page],
      providers: [provideRouter([]), { provide: AppEnvironment, useValue: { showsDevelopment: () => true } }, { provide: SHOWN_CORPUS, useValue: corpus }],
    });
    const fixture = TestBed.createComponent(page);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('keeps a refused figure in its place: the corpus list carries the refusal, and never throws for one', () => {
    // U8 is refused in every idiom (revision 7): given as a corpus case, it is listed with its refusals.
    const u8 = UNSEEN.find((u) => u.id === 'U8')!;
    const shown = shownDirections('areas', [u8]);
    expect(shown.map((d) => [d.idiom, isRefusedDirection(d)])).toEqual([['spatial', true], ['kinetic', true], ['field', true]]);
    // And every set keeps its places: one per case finds each case, refused or not.
    expect(figureSet(refusedCorpus(), 'one-per-case', 1).map((d) => d.case.id)).toEqual(CASES.map((c) => c.id));
    expect(figureSet(refusedCorpus(), 'all', 1).length).toBe(36);
  });

  it('pass E page: shows the refusal where the figure would be, in a set of the same size', () => {
    const page = render(StudyMatchPage, refusedCorpus);
    expect(page.querySelector('h2')!.textContent).toContain('Figure 1 of 12');
    const note = page.querySelectorAll('[data-study-refusal]');
    expect(note.length).toBe(1);
    expect(note[0].textContent).toContain('Not drawn.');
    expect(note[0].textContent).toContain('a reason given by this check');
    expect(page.querySelector('app-study-figure')).toBeNull();
  });

  it('study page: shows each refused corpus figure as refused, by case and idiom', () => {
    // One case refused in one idiom; the rest are the corpus as drawn.
    const one = (pack: PackId): ShownDirection[] => shownDirections(pack).map((d) => (d.case.id === CASES[0].id && d.idiom === 'kinetic' ? { case: d.case, idiom: d.idiom, refusal: { caseId: d.case.id, idiom: d.idiom, tried: [{ pattern: 'test', lacks: ['a reason given by this check'] }] } } : d));
    const page = render(StudyPage, one);
    const notes = [...page.querySelectorAll('[data-study-refusal]')].map((n) => n.getAttribute('data-study-refusal'));
    expect(notes).toEqual([`${CASES[0].id}-kinetic`]);
    expect(page.querySelector(`#study-${CASES[0].id}-kinetic`)!.textContent).toBe('kinetic');
    // Its other idioms are still drawn.
    expect(page.querySelector(`#study-${CASES[0].id}-spatial`)).not.toBeNull();
  });
});
