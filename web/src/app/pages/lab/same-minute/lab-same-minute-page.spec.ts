import { TestBed } from '@angular/core/testing';

import { AppEnvironment } from '../../../shared/app-environment';
import { LabSameMinutePage } from './lab-same-minute-page';
import type { Seat } from './same-minute-sound';
import { TableSound } from './same-minute-sound';
import { TEXT } from './same-minute-text';

/**
 * The same minute, twice (Lab): both times the same sound, no questions and nothing said about what
 * there was to hear, a way out at any time, and closer listening only afterwards.
 */
describe('Lab: The same minute, twice', () => {
  async function mount(development = true) {
    TestBed.resetTestingModule();
    const calls: string[] = [];
    let heard: (toTheEnd: boolean) => void = () => {};
    const sound = {
      lines: [{ at: 3, seat: 'b' as Seat, text: 'Can you pass me the bread?' }],
      seconds: 57,
      prepare: async (lang: string) => void calls.push(`prepare ${lang}`),
      playMinute: (...settings: unknown[]) => (calls.push(['minute', ...settings].join(' ')), new Promise<boolean>((done) => (heard = done))),
      sitCloser: (who: Seat | null, at?: number) => void calls.push(`closer ${who} ${at ?? ''}`.trim()),
      position: () => 0,
      stop: () => (calls.push('stop'), heard(false)),
      check: () => void calls.push('check'),
    };
    TestBed.configureTestingModule({
      imports: [LabSameMinutePage],
      providers: [{ provide: AppEnvironment, useValue: { showsDevelopment: () => development } }, { provide: TableSound, useValue: sound }],
    });
    const fixture = TestBed.createComponent(LabSameMinutePage);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      for (let k = 0; k < 3; k++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    const q = (name: string) => root.querySelector<HTMLElement>(`[data-table="${name}"]`);
    const click = async (name: string) => (q(name)!.click(), settle());
    const end = async () => (heard(true), settle());
    await settle();
    return { fixture, root, q, click, end, settle, calls };
  }

  it('plays the same minute both times, with nothing to press but a way out', async () => {
    const { root, q, click, end, calls } = await mount();
    await click('sit');
    const buttons = () => [...root.querySelectorAll('dialog button, dialog [role=button], dialog input')].map((b) => b.getAttribute('data-table'));
    expect(buttons()).toEqual(['leave']);
    await end();
    expect(q('between')!.textContent).toContain('exactly as it was');
    await click('again');
    expect(buttons()).toEqual(['leave']);
    await end();
    expect(calls.filter((c) => c.startsWith('minute'))).toEqual(['minute', 'minute']);
    expect(calls.some((c) => c.startsWith('closer'))).toBe(false);
  });

  it('lets the person sit closer afterwards, and says that this changes the sound', async () => {
    const { root, q, click, end, settle, calls } = await mount();
    await click('sit');
    await end();
    await click('again');
    await end();
    expect(q('after')!.textContent).toContain('This does change the sound.');
    root.querySelector('[data-seat="d"]')!.dispatchEvent(new MouseEvent('click'));
    await settle();
    expect(root.querySelector('[data-seat="d"]')!.getAttribute('aria-pressed')).toBe('true');
    await click('everyone');
    await click('words');
    root.querySelector<HTMLButtonElement>('[data-table="lines"] button')!.click();
    expect(calls.filter((c) => c.startsWith('closer'))).toEqual(['closer d', 'closer null', 'closer b 2.6']);
    await click('leave');
    expect(q('room')).toBeNull();
  });

  it('can be left at any time, and then starts from the beginning', async () => {
    const { q, click, calls } = await mount();
    await click('sit');
    await click('leave');
    expect(calls.at(-1)).toBe('stop');
    expect(q('room')).toBeNull();
    await click('sit');
    expect(q('between')).toBeNull();
    expect(calls.filter((c) => c === 'minute')).toHaveLength(2);
  });

  it('asks nothing and keeps nothing', async () => {
    const { root, click, end } = await mount();
    const before = JSON.stringify(localStorage);
    await click('sit');
    await end();
    await click('again');
    await end();
    expect(root.querySelector('textarea, select, input[type=radio], input[type=checkbox], input:not([type=range])')).toBeNull();
    expect(JSON.stringify(localStorage)).toBe(before);
    for (const t of Object.values(TEXT)) for (const s of [t.scene, t.listen, t.same, t.other, t.after, t.closer]) expect(s).not.toContain('?');
  });

  it('has all its words in both languages, and gets the sound of the chosen one', async () => {
    const { root, settle, calls } = await mount();
    expect(Object.keys(TEXT.tr)).toEqual(Object.keys(TEXT.en));
    for (const t of Object.values(TEXT)) expect(t.voices).toContain(`“${t.leave}”`);
    root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await settle();
    expect(calls.filter((c) => c.startsWith('prepare'))).toEqual(['prepare en', 'prepare tr']);
    expect(root.textContent).toContain('Sofraya otur');
  });

  it('shows only its title outside the development build', async () => {
    const { root, calls } = await mount(false);
    expect(root.querySelectorAll('button')).toHaveLength(0);
    expect(calls).toEqual([]);
  });
});
