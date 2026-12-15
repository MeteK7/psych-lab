import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import { AppEnvironment } from '../../../shared/app-environment';
import { Cs3LabRunner } from './cs3-lab-runner';
import { LabCs3V6Page } from './lab-cs3-v6-page';
import { CS3_V6, Cs3V6Content } from './v6-content';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 v6 in the Lab (docs/cs3-v6-plan.md, approved 2026-12-15 with three amendments): the improved
 * steps in English and Turkish beside the live ones. The same step ids, result keys, readings, choices
 * and ratings as v5; less text; no Done; the approved wording; and nothing saved or sent.
 */
describe('Lab: CS3 now and improved', () => {
  describe('content v6', () => {
    const shape = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v;
    const ids = (c: Cs3V6Content) => ({
      scenarios: c.situation.scenarios.map((s) => [s.id, s.readings.map((r) => [r.id, r.kind])]),
      own: c.situation.own_readings.map((r) => [r.id, r.kind]),
      find: c.find.options.map((o) => [o.id, 'follow' in o]),
      drawn: Object.keys(c.scene.alt.drawn),
      names: Object.keys(c.scene.names),
    });
    const slots = (c: Cs3V6Content) => JSON.stringify(c).match(/\{[a-z]+\}/g)?.sort();

    it('is the same in English and Turkish: every key, id, kind and placeholder', () => {
      const { en, tr } = CS3_V6;
      expect([en.version, tr.version]).toEqual(['6', '6']);
      expect([en.language, tr.language]).toEqual(['en', 'tr']);
      expect(shape({ ...tr, language: 'x' })).toEqual(shape({ ...en, language: 'x' }));
      expect(ids(tr)).toEqual(ids(en));
      expect(slots(tr)).toEqual(slots(en));
    });

    it('keeps v5’s situations, readings, choices and both ratings, word for word, so the records keep their meaning', () => {
      const en = CS3_V6.en;
      expect(en.id).toBe(CS_NOT_ENOUGH_V5.id);
      expect(en.safety).toBe(CS_NOT_ENOUGH_V5.safety);
      expect(en.situation.scenarios).toEqual(CS_NOT_ENOUGH_V5.situation.scenarios);
      expect(en.situation.own_readings).toEqual(CS_NOT_ENOUGH_V5.situation.own_readings);
      expect(en.find.options).toEqual(CS_NOT_ENOUGH_V5.find.options);
      expect(en.first.certainty).toEqual(CS_NOT_ENOUGH_V5.first.certainty);
      expect(en.after.certainty).toEqual(CS_NOT_ENOUGH_V5.after.certainty);
    });

    it('has the approved wording', () => {
      const { en, tr } = CS3_V6;
      expect(en.after.sentence).toBe('Your first reading may still be right. The question is what the facts alone can tell you.');
      expect(tr.after.sentence).toBe('İlk yorumun yine de doğru olabilir. Asıl soru, olanların tek başına sana neyi söyleyebildiği.');
      expect([en.situation.own_label, tr.situation.own_label]).toEqual([
        'Describe it in a few words: what did you see or hear? (Only you see this; it isn\'t saved.)',
        'Birkaç kelimeyle anlat: ne gördün ya da duydun? (Bunu yalnızca sen görürsün; kaydedilmez.)',
      ]);
      expect([en.first.ask, tr.first.ask]).toEqual(['What do you think it means? Pick the closest, or write your own:', 'Sence bu ne anlama geliyor? En yakın olanı seç ya da kendin yaz:']);
      expect([en.fit.facts_label, en.fit.yours_label, tr.fit.facts_label, tr.fit.yours_label]).toEqual(['What happened', 'What you thought', 'Ne oldu', 'Senin düşündüğün']);
      expect([en.fit.fits_some, en.fit.fits_none]).toEqual(['What happened fits {n} readings, including yours.', 'Only your reading fits, as you see it. It may be right.']);
      expect([tr.fit.fits_some, tr.fit.fits_none]).toEqual(['Olan, seninki de dahil {n} yoruma uyuyor.', 'Sana göre yalnızca senin yorumun uyuyor. Doğru olabilir.']);
      expect([en.fit.own_label, tr.fit.own_label]).toEqual(['Add another reading (optional)', 'Başka bir yorum ekle (isteğe bağlı)']);
      expect([en.after.before_now, tr.after.before_now]).toEqual(['Before {before} · Now {now}', 'Önce {before} · Şimdi {now}']);
      expect(`${en.after.take_label} ${en.after.take}`).toBe('To take with you: What did I actually see, and what did I add?');
      expect(`${tr.after.take_label} ${tr.after.take}`).toBe('Yanına al: Gerçekte ne gördüm, üstüne ne ekledim?');
      expect([en.scene.own_caption, tr.scene.own_caption]).toEqual(['Your own reading', 'Senin yorumun']);
    });

    it('moves v5’s explanations to "Why this exercise?", worded as now, with no new claims', () => {
      expect(CS3_V6.en.why.moved).toEqual([CS_NOT_ENOUGH_V5.fit.hint, CS_NOT_ENOUGH_V5.after.no_direction, CS_NOT_ENOUGH_V5.after.compared_means]);
      expect(CS3_V6.tr.why.moved.length).toBe(3);
    });

    it('keeps out the words the self-test ruled out', () => {
      const texts = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []);
      for (const c of [CS3_V6.en, CS3_V6.tr])
        for (const t of texts({ ...c, id: '', version: '', language: '' })) expect(t).not.toMatch(/\b(session|phase|study|AI|Gemini|facet|scene|sahne)\b/i);
    });
  });

  describe('the page', () => {
    async function mount(development = true) {
      TestBed.configureTestingModule({
        imports: [LabCs3V6Page],
        providers: [provideRouter([]), { provide: AppEnvironment, useValue: { showsDevelopment: () => development } }],
      });
      const fixture = TestBed.createComponent(LabCs3V6Page);
      const settle = async () => {
        for (let i = 0; i < 3; i++) {
          fixture.detectChanges();
          await new Promise((resolve) => setTimeout(resolve));
          await fixture.whenStable();
        }
      };
      await settle();
      const root = fixture.nativeElement as HTMLElement;
      const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
      const act = async (el: HTMLElement | undefined) => {
        expect(el, 'an element to act on').toBeTruthy();
        el!.click();
        await settle();
      };
      const button = (text: string) => Array.from(root.querySelectorAll('button')).find((b) => b.textContent!.trim() === text && !b.disabled);
      const label = (start: string) => Array.from(root.querySelectorAll('label')).find((l) => l.textContent!.trim().startsWith(start))?.querySelector('input') ?? undefined;
      const rate = (n: number) => Array.from(root.querySelectorAll<HTMLInputElement>('app-rating-scale input[type="radio"]'))[n];
      const runner = () => fixture.debugElement.query(By.directive(Cs3LabRunner)).componentInstance as Cs3LabRunner;
      return { fixture, root, q, act, button, label, rate, runner, settle };
    }

    /** One path through the five steps, the same in both versions: "A friend hasn't replied", two readings ticked, "I'll ask them". */
    async function walk(m: Awaited<ReturnType<typeof mount>>, words: { next: string; finish: string; done?: string }) {
      const { act, button, label, rate } = m;
      await act(label(CS3_V6.en.situation.scenarios[1].text.slice(0, 12)) ?? undefined);
      await act(button(words.next));
      await act(m.root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')[1]);
      await act(rate(8));
      await act(button(words.next));
      const boxes = () => Array.from(m.root.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]:not([disabled])'));
      await act(boxes()[0]);
      await act(boxes()[3]);
      if (words.done) await act(button(words.done));
      await act(button(words.next));
      await act(m.root.querySelector<HTMLInputElement>('input[name="cs3-find"][value="ask"]')!);
      await act(button(words.next));
      await act(rate(6));
      await act(button(words.finish));
    }

    const withoutSource = (o: { result: Record<string, unknown> }) => {
      const { visual_source, ...rest } = o.result;
      return { ...o, result: rest, drawn: typeof visual_source };
    };

    it('shows nothing outside the development build', async () => {
      const { root } = await mount(false);
      expect(root.querySelector('app-cs3-lab-runner')).toBeNull();
    });

    it('records the same steps, keys, ids and ratings in both versions (only the picture’s version differs), and saves or sends nothing', async () => {
      const improved = await mount();
      await walk(improved, { next: 'Next', finish: 'Finish' });
      const v6 = improved.runner().outcomes();
      TestBed.resetTestingModule();
      const current = await mount();
      await current.act(current.q('[data-v6="previous"]'));
      await walk(current, { next: 'Next', finish: 'Finish', done: 'Done' });
      const v5 = current.runner().outcomes();

      expect(v6.length).toBe(5);
      expect(v6.map(withoutSource)).toEqual(v5.map(withoutSource));
      expect(v6[2].result).toMatchObject({ fits: ['busy', 'forgot'], own_added: false, something_else: false });
      expect([v6[1].ratings, v6[4].ratings]).toEqual([{ cs3_certainty_pre: 8 }, { cs3_certainty_post: 6 }]);
      expect(v6[4].next?.exercise).toBe('action_bridge');
      // The picture drawn is named: v5 as cs3.situation@1, v6 with thoughts as @2.
      expect(String(v5[2].result['visual_source'])).toMatch(/^scene:cs3\.situation@1;/);
      expect(String(v6[2].result['visual_source'])).toMatch(/^scene:cs3\.situation@2;/);
    });

    it('in Step 3: the readings once, as tick boxes, a line that follows them, no Done and no look buttons', async () => {
      const m = await mount();
      const { act, button, label, rate, q, root } = m;
      await act(label(CS3_V6.en.situation.scenarios[1].text.slice(0, 12)));
      await act(button('Next'));
      await act(root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')[1]);
      await act(rate(8));
      await act(button('Next'));
      expect(button('Done')).toBeUndefined();
      expect(root.querySelector('.look')).toBeNull();
      expect(q('[data-v6="fits"]').textContent).toBe('Only your reading fits, as you see it. It may be right.');
      const boxes = Array.from(root.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'));
      // The four other readings and "something else": the first reading isn't offered again.
      expect(boxes.length).toBe(5);
      await act(boxes[0]);
      await act(boxes[1]);
      expect(q('[data-v6="fits"]').textContent).toBe('What happened fits 3 readings, including yours.');
      expect(q('.facts').textContent).toContain('What you thought');
    });

    it('in Step 5: both answers only after the second rating, then the sentence and the question to take away', async () => {
      const m = await mount();
      const { act, button, label, rate, q, root } = m;
      await act(label(CS3_V6.en.situation.scenarios[1].text.slice(0, 12)));
      await act(button('Next'));
      await act(root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]')[0]);
      await act(rate(7));
      await act(button('Next'));
      await act(button('Next'));
      await act(root.querySelector<HTMLInputElement>('input[name="cs3-find"][value="leave"]')!);
      await act(button('Next'));
      expect(root.querySelector('[data-v6="compare"]')).toBeNull();
      expect(root.querySelector('[data-v6="take"]')).toBeNull();
      await act(rate(7));
      expect(q('[data-v6="compare"]').textContent).toContain('Before 7 · Now 7');
      expect(q('[data-v6="compare"]').textContent).toContain(CS3_V6.en.after.sentence);
      expect(q('[data-v6="take"]').textContent!.replace(/\s+/g, ' ').trim()).toBe('To take with you: What did I actually see, and what did I add?');
    });

    it('runs the improved steps in Turkish, and the current ones in English only', async () => {
      const m = await mount();
      await m.act(m.q('[data-v6="tr"]'));
      expect(m.root.querySelector('app-cs-not-enough-v6')!.getAttribute('lang')).toBe('tr');
      expect(m.root.textContent).toContain(CS3_V6.tr.situation.ask);
      expect(m.q('[data-v6="why"]').textContent).toContain(CS3_V6.tr.why.label);
      await m.act(m.q('[data-v6="previous"]'));
      expect(m.q('[data-v6="english-only"]')).toBeTruthy();
      expect(m.root.textContent).toContain(CS_NOT_ENOUGH_V5.situation.ask);
      expect(m.root.textContent).not.toContain(CS3_V6.tr.situation.ask);
    });

    it('never puts what the person writes into the picture', async () => {
      const m = await mount();
      const { act, button, label, rate, root, settle } = m;
      await act(label(CS3_V6.en.situation.scenarios[1].text.slice(0, 12)));
      await act(button('Next'));
      const radios = root.querySelectorAll<HTMLInputElement>('app-card-pick input[type="radio"]');
      await act(radios[radios.length - 1]);
      const own = root.querySelector<HTMLInputElement>('app-card-pick input[type="text"]')!;
      own.value = 'Written by me';
      own.dispatchEvent(new Event('input'));
      await settle();
      await act(rate(9));
      await act(button('Next'));
      const added = root.querySelector<HTMLInputElement>('form.own input')!;
      added.value = 'Added by me';
      added.dispatchEvent(new Event('input'));
      await settle();
      await act(button('Add'));
      const slot = root.querySelector('app-visual-slot')!;
      expect(slot.innerHTML).toContain(CS3_V6.en.scene.own_caption);
      expect(slot.innerHTML).not.toMatch(/by me/);
    });
  });

  it('uses no service, request or storage: what the person does stays in memory on the page', async () => {
    const files = ['lab-cs3-v6-page.ts', 'cs3-lab-runner.ts', 'cs-not-enough-v5.ts', 'v5-store.ts', 'cs-not-enough-v6.ts', 'v6-content.ts', 'v6-source.ts'];
    const src = (await Promise.all(files.map((f) => readFile(`src/app/pages/lab/cs3-v6/${f}`, 'utf-8')))).join('\n') as string;
    expect(src).not.toMatch(/ApiService|HttpClient|localStorage|sessionStorage|fetch\(|indexedDB/);
  });
});
