import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionPage } from '../../../flow/session-page';
import { AppEnvironment } from '../../../shared/app-environment';
import { EXIT_TO, GuideVisit, leavingExercise } from '../../../shared/guide-visit';
import type { GuideRequest, Shown } from './guide';
import { TEXT } from './guide-text';
import { GuideTransport } from './guide-transport';
import { VoiceDevice } from './guide-voice-device';
import { LabGuidePage } from './lab-guide-page';

@Component({ template: 'Elsewhere' })
class Elsewhere {}

/**
 * From a conversation with the Guide into a Try it exercise and back (docs/conversation-guide-exercises.md):
 * the conversation is still there, the Guide learns nothing the person doesn't send, and it's only offered
 * where it's safe. Both real pages, with the app's own guards; a fake relay answers.
 */
describe('Lab: A Conversation Guide and the exercises', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', text, playing: '', support: false, ...over });

  async function open(answers: (Shown | Promise<Shown>)[] = [reply('That sounds tiring.'), reply('Thursday is close.')]) {
    localStorage.clear();
    TestBed.resetTestingModule();
    const sent: GuideRequest[] = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'lab/guide', component: LabGuidePage, canDeactivate: [(page: LabGuidePage) => page.mayLeave()] },
          { path: 'session', component: SessionPage, canDeactivate: [leavingExercise] },
          { path: 'elsewhere', component: Elsewhere },
        ]),
        { provide: AppEnvironment, useValue: { showsDevelopment: () => true, offers: () => true } },
        { provide: VoiceDevice, useValue: { ready: async () => false } },
        { provide: GuideTransport, useValue: { health: async () => ({ ok: true, left: 50, madeUp: false }), ask: async (r: GuideRequest) => (sent.push(structuredClone(r)), (await answers.shift()) ?? { kind: 'none', why: 'failure' }) } },
      ],
    });
    const harness = await RouterTestingHarness.create('/lab/guide');
    const backend = TestBed.inject(HttpTestingController);
    const root = () => harness.routeNativeElement!;
    const q = <T extends HTMLElement>(name: string) => root().querySelector<T>(`[data-guide="${name}"]`);
    const settle = async () => {
      for (let k = 0; k < 4; k++) {
        await new Promise((r) => setTimeout(r));
        backend.match((r) => r.url.startsWith('/api/sessions/')).forEach((r) => (saved.push(JSON.stringify(r.request.body)), r.flush({})));
        harness.detectChanges();
        await harness.fixture.whenStable();
      }
    };
    const saved: string[] = [];
    const click = async (name: string) => {
      q<HTMLButtonElement>(name)!.click();
      await settle();
    };
    const press = async (text: string) => {
      [...root().querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!.click();
      await settle();
    };
    const write = async (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
      el.value = text;
      el.dispatchEvent(new Event('input'));
      await settle();
    };
    const box = () => q<HTMLTextAreaElement>('input')!;
    const say = async (text: string) => {
      await write(box(), text);
      await click('send');
    };
    const exercise = async (id: string) => {
      if (!q('exercise-list')) await click('exercises');
      root().querySelector<HTMLButtonElement>(`[data-exercise="${id}"]`)!.click();
      await settle();
    };
    const said = () => [...root().querySelectorAll('ol li:not([data-guide="greeting"]) .said')].map((e) => e.textContent);
    await settle();
    return { harness, root, q, settle, click, press, write, box, say, exercise, said, sent, saved, url: () => TestBed.inject(Router).url };
  }

  /** "Write down your goal", from Begin to its end. */
  async function doGoal({ root, press, write, settle }: Awaited<ReturnType<typeof open>>) {
    const rate = async () => {
      root().querySelector<HTMLInputElement>('input[type="radio"][value="5"]')!.click();
      await settle();
      await press('Continue');
    };
    await press('Begin');
    await rate();
    const [goal, topic] = root().querySelectorAll<HTMLInputElement>('input[type="text"]');
    await write(goal, 'finish the statistics course');
    await write(topic, 'chapter 3');
    await press('Continue');
    root().querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    await settle();
    await press('Continue');
    await rate();
  }

  it('opens an exercise and comes back to the same conversation, with what was in the writing box', async () => {
    const p = await open();
    await p.say('I keep putting off my statistics course.');
    await p.write(p.box(), 'Half a sentence');
    await p.exercise('action_bridge');
    expect(p.url()).toBe('/session?mode=try&condition=action_bridge');
    expect(p.root().textContent).toContain('Plan your first step');
    expect(p.q('return')!.textContent).toContain('Your conversation is still open.');
    await p.click('back');
    expect(p.said()).toEqual(['I keep putting off my statistics course.', 'That sounds tiring.']);
    expect(p.box().value).toBe('Half a sentence');
    await p.say('Never mind.');
    expect(p.sent[1].messages.map((m) => m.text)).toEqual([TEXT.en.greeting, 'I keep putting off my statistics course.', 'That sounds tiring.', 'Never mind.']);
  });

  it('brings the person’s words back only when they ask, and sends nothing by itself', async () => {
    const p = await open();
    await p.say('I keep putting off my statistics course.');
    await p.exercise('goal_restatement');
    await doGoal(p);
    await p.click('bring');
    expect(p.box().value).toBe('From “Write down your goal”: finish the statistics course');
    expect(p.q('brought')!.textContent).toBe(TEXT.en.brought);
    expect(p.sent).toHaveLength(1);
    await p.write(p.box(), '');
    expect(p.q('brought')).toBeNull();
    await p.say('I wrote down a goal.');
    expect(JSON.stringify(p.sent[1])).not.toContain('finish the statistics');
    // Try it keeps only that the exercise ran, as always.
    expect(p.saved.length).toBeGreaterThan(0);
    expect(p.saved.join()).not.toContain('statistics');
  });

  it('tells the Guide nothing when the person just comes back', async () => {
    const p = await open();
    await p.say('I keep putting off my statistics course.');
    await p.exercise('goal_restatement');
    await doGoal(p);
    expect([...p.root().querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Done')).toBe(false);
    await p.click('back-after');
    expect(p.box().value).toBe('');
    expect(p.q('brought')).toBeNull();
    await p.say('Something else now.');
    expect(JSON.stringify(p.sent[1])).not.toMatch(/exercise|goal/i);
  });

  it('asks before stopping a running exercise, and stays if the person says no', async () => {
    const p = await open();
    await p.say('Hello.');
    await p.exercise('goal_restatement');
    await p.press('Begin');
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await p.click('back');
    expect(p.url()).toContain('/session');
    ask.mockReturnValue(true);
    await p.click('back');
    expect(p.said()).toEqual(['Hello.', 'That sounds tiring.']);
  });

  it('asks before going anywhere else, and then drops the conversation', async () => {
    const p = await open();
    await p.say('Hello.');
    await p.exercise('action_bridge');
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await p.harness.navigateByUrl('/elsewhere').catch(() => null);
    expect(ask).toHaveBeenCalledWith(TEXT.en.leave);
    expect(p.url()).toContain('/session');
    ask.mockReturnValue(true);
    await p.harness.navigateByUrl('/elsewhere');
    await p.harness.navigateByUrl('/lab/guide');
    await p.settle();
    expect(p.said()).toEqual([]);
  });

  it('leaves quickly from an exercise without asking, and drops the conversation', async () => {
    const p = await open();
    await p.say('Hello.');
    await p.exercise('action_bridge');
    const visit = TestBed.inject(GuideVisit);
    const kept = visit.open()!;
    const gone = vi.fn();
    visit.goTo = gone;
    const ask = vi.spyOn(window, 'confirm');
    p.q<HTMLButtonElement>('exit')!.click();
    expect(gone).toHaveBeenCalledWith(EXIT_TO);
    expect(ask).not.toHaveBeenCalled();
    expect([visit.open(), kept.flow.messages()]).toEqual([null, []]);
  });

  it('isn’t there after a sign of danger or a blocked message', async () => {
    for (const answer of [reply('Are you safe?', { support: true }), reply('I’m glad you told me.', { danger: 'abuse' }), { kind: 'none', why: 'blocked' } as Shown]) {
      const p = await open([answer]);
      await p.click('exercises');
      expect(p.q('exercise-list')).not.toBeNull();
      await p.say('An invented message.');
      expect([p.q('exercises'), p.q('exercise-list')]).toEqual([null, null]);
    }
  });

  it('waits for a reply that is on its way, which may open support', async () => {
    let arrive: (s: Shown) => void = () => {};
    const p = await open([new Promise<Shown>((r) => (arrive = r))]);
    await p.click('exercises');
    await p.say('Hello.');
    const buttons = [...p.root().querySelectorAll<HTMLButtonElement>('[data-exercise]')];
    expect(buttons.length).toBeGreaterThan(4);
    expect(buttons.every((b) => b.disabled)).toBe(true);
    arrive(reply('Hi.'));
    await p.settle();
    expect(buttons.some((b) => b.disabled)).toBe(false);
  });

  it('keeps the Turkish page in Turkish, and says that the exercises are in English', async () => {
    const p = await open();
    p.root().querySelector<HTMLButtonElement>('button[lang="tr"]')!.click();
    await p.settle();
    await p.click('exercises');
    expect(p.q('exercises-language')!.textContent).toBe(TEXT.tr.exercisesLanguage);
    await p.exercise('action_bridge');
    expect(p.q('return')!.textContent).toContain('Konuşman hâlâ açık.');
    await p.click('back');
    expect(p.root().textContent).toContain(TEXT.tr.greeting);
  });

  it('leaves an exercise opened from its area as it was', async () => {
    const p = await open();
    await p.harness.navigateByUrl('/session?mode=try&condition=action_bridge');
    await p.settle();
    expect(p.q('return')).toBeNull();
    expect([...p.root().querySelectorAll('a')].map((a) => a.textContent)).toContain('Back');
  });
});
