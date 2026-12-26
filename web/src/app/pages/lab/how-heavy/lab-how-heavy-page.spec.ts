import { TestBed } from '@angular/core/testing';

import { AppEnvironment } from '../../../shared/app-environment';
import { HeavySound } from './how-heavy-sound';
import { TEXT } from './how-heavy-text';
import type { Thing } from './how-heavy-weight';
import { depth, needs, START_WEIGHT, step, strain, thing, THINGS, UP } from './how-heavy-weight';
import { LabHowHeavyPage } from './lab-how-heavy-page';

/**
 * How heavy is it? (Lab): weights come only from the person, the order never changes one, nothing has to
 * be picked up, and the page neither asks, scores nor keeps anything.
 */
describe('Lab: How heavy is it? The feel of weight', () => {
  /** Pulls a thing for so many seconds and says when it was picked up. */
  function pull(weight: number, by: number, seconds = 10, light = false): number | null {
    const t: Thing = { ...thing('phone', 600), weight };
    for (let s = 0; s < seconds; s += 1 / 60) if (step([t], { id: 'phone', pull: by }, 1 / 60, light).some((e) => e.what === 'up')) return s;
    return null;
  }

  it('makes a heavier thing need a harder and a longer pull', () => {
    expect(needs(0.2)).toBeLessThan(needs(0.5));
    expect(needs(0.5)).toBeLessThan(needs(0.9));
    expect(pull(0.1, 340)!).toBeLessThan(pull(0.5, 340)!);
    expect(pull(0.5, 340)!).toBeLessThan(pull(0.85, 340)!);
    expect(pull(0.85, 340)!).toBeGreaterThan(2);
    expect(pull(0.7, 150)).toBeNull();
  });

  it('lets something be too heavy to lift, unless everything is made light', () => {
    expect(pull(1, 2000)).toBeNull();
    expect(strain(1, 2000)).toBeLessThan(1);
    expect(pull(1, UP + 20, 2, true)).not.toBeNull();
  });

  it('never changes a weight by itself, whatever is lifted, dropped or laid beside it', () => {
    const things = THINGS.map((id, i) => ({ ...thing(id, i * 200), weight: i / 5 }));
    for (let n = 0; n < 400; n++) step(things, n % 100 < 60 ? { id: things[n % 5].id, pull: 300 } : null, 1 / 60);
    expect(things.map((t) => t.weight)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  it('bends the shelf more under a heavier thing', () => {
    expect(depth([{ x: 600, sag: 60 }], 600)).toBeGreaterThan(depth([{ x: 600, sag: 20 }], 600));
    expect(depth([{ x: 600, sag: 60 }], 60)).toBe(0);
  });
});

describe('Lab: How heavy is it? The two mornings', () => {
  async function mount(development = true) {
    TestBed.resetTestingModule();
    const heard: string[] = [];
    const sound = { on: () => true, toggle: () => {}, start: () => heard.push('start'), stop: () => heard.push('stop'), pulling: () => {}, landed: () => {}, curtain: () => {}, awake: (id: string) => heard.push(id) };
    TestBed.configureTestingModule({
      imports: [LabHowHeavyPage],
      providers: [{ provide: AppEnvironment, useValue: { showsDevelopment: () => development } }, { provide: HeavySound, useValue: sound }],
    });
    const fixture = TestBed.createComponent(LabHowHeavyPage);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async (seconds = 0) => {
      for (let s = 0; s < seconds; s += 1 / 60) fixture.componentInstance.tick(1 / 60);
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await settle();
    const q = (name: string) => root.querySelector<HTMLElement>(`[data-heavy="${name}"]`);
    const click = async (name: string, times = 1) => {
      for (let n = 0; n < times; n++) q(name)!.click();
      await settle(0.5);
    };
    const at = (id: string) => root.querySelector<SVGElement>(`[data-thing="${id}"]`)!;
    const key = async (id: string, name: string, seconds = 0.3) => {
      at(id).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      await settle(seconds);
      at(id).dispatchEvent(new KeyboardEvent('keyup', { key: name, bubbles: true }));
      await settle(3);
    };
    const curtain = async () => {
      q('curtain')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await settle(1);
    };
    const pictures = () => [...root.querySelectorAll('[data-heavy="kept"] svg')].map((s) => s.getAttribute('aria-label'));
    return { root, q, click, at, key, curtain, settle, pictures, heard };
  }

  it('goes from a morning through an evening to the morning again, and shows both', async () => {
    const { q, click, key, curtain, pictures, heard } = await mount();
    await click('begin');
    expect(q('done')).toBeNull();
    await curtain();
    await key('phone', 'ArrowUp', 4);
    await key('kettle', 'ArrowUp', 4);
    await click('done');
    expect(q('line')!.textContent).toBe(TEXT.en.nightLine);
    await key('phone', 'ArrowRight');
    await key('shoes', 'ArrowDown');
    await click('sleep');
    await curtain();
    expect(q('line')!.textContent).toBe(TEXT.en.againLine);
    await key('kettle', 'ArrowUp', 4);
    await key('phone', 'ArrowUp', 4);
    await click('done');
    expect(heard).toEqual(['start', 'phone', 'kettle', 'kettle', 'phone']);
    expect(pictures()).toEqual([
      'Phone, Kettle, Box (not picked up), Unopened letter (not picked up), Shoes (not picked up)',
      'Kettle, Phone, Box (not picked up), Unopened letter (not picked up), Shoes (on the floor)',
    ]);
    await click('another');
    expect(q('line')!.textContent).toBe(TEXT.en.nightLine);
  });

  it('lets a thing stay down, says that this is fine, and takes everything’s weight away on request', async () => {
    const { q, click, at, key, curtain, settle } = await mount();
    await click('begin');
    await curtain();
    at('letter').dispatchEvent(new FocusEvent('focus'));
    await settle();
    await click('heavier', 9);
    await key('letter', 'ArrowUp', 4);
    expect(q('line')!.textContent).toBe(TEXT.en.stuckLine);
    expect(at('letter').querySelector('.awake')).toBeNull();
    await click('light');
    expect(q('weigh')).toBeNull();
    await key('letter', 'ArrowUp', 2);
    expect(at('letter').querySelector('.awake')).not.toBeNull();
    await click('light');
    expect(q('weigh')).not.toBeNull();
  });

  it('lets something be taken off the floor after all', async () => {
    const { click, at, key, curtain } = await mount();
    await click('begin');
    await curtain();
    await click('done');
    await key('own', 'ArrowDown');
    expect(at('own').getAttribute('aria-label')).toBe('Box, on the floor');
    await click('sleep');
    await curtain();
    await key('own', 'ArrowUp', 4);
    expect(at('own').getAttribute('aria-label')).toBe('Box');
  });

  it('keeps nothing, and forgets the weights and the words when the person leaves', async () => {
    const { root, q, click, settle, curtain, at } = await mount();
    const before = JSON.stringify(localStorage);
    await click('begin');
    await curtain();
    const tag = q('tag') as HTMLTextAreaElement;
    tag.value = 'An invented phone call';
    tag.dispatchEvent(new Event('input'));
    await settle();
    expect(at('own').getAttribute('aria-label')).toBe('An invented phone call');
    await click('leave');
    expect(q('room')).toBeNull();
    expect(JSON.stringify(localStorage)).toBe(before);
    await click('begin');
    expect((q('tag') as HTMLTextAreaElement).value).toBe('');
    expect(root.querySelector('input, select')).toBeNull();
  });

  it('starts everything at the same weight, asks nothing and has all its words in both languages', async () => {
    expect(new Set(THINGS.map((id) => thing(id, 0).weight))).toEqual(new Set([START_WEIGHT]));
    expect(Object.keys(TEXT.tr)).toEqual(Object.keys(TEXT.en));
    expect(Object.keys(TEXT.tr.things)).toEqual(Object.keys(TEXT.en.things));
    for (const t of Object.values(TEXT)) {
      for (const [name, s] of Object.entries(t)) if (typeof s === 'string' && name !== 'title') expect(s).not.toContain('?');
      expect(t.care).toContain(`“${t.light}”`);
      expect(t.care).toContain(`“${t.leave}”`);
    }
    const { root, settle } = await mount();
    root.querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await settle();
    expect(root.textContent).toContain(TEXT.tr.scene);
  });

  it('shows only its title outside the development build', async () => {
    const { root } = await mount(false);
    expect(root.querySelectorAll('button')).toHaveLength(0);
  });
});
