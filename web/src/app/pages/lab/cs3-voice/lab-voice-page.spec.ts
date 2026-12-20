import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { LabVoicePage } from './lab-voice-page';
import type { Shown } from './voice';
import type { TurnRequest } from './voice-turn';
import { VoiceTransport } from './voice-transport';

// @ts-expect-error: the spec runs in Node; the app's types don't include Node's.
import { readFile } from 'node:fs/promises';

/**
 * CS3 voice, the Lab page (docs/cs3-voice/plan.md): the note before anything is written, the AI mark on
 * every reply, the page's own safety wording for a heavy scope, the CS1 offer, the turn limit and the
 * ending, the fallback, stopping at any time, both languages, and nothing saved or sent except through
 * the relay. A fake relay answers.
 */
describe('Lab: CS3 with a voice', () => {
  async function mount(answers: Shown[]) {
    const sent: TurnRequest[] = [];
    const transport = {
      health: async () => ({ ok: true, left: 10 }),
      turn: async (req: TurnRequest) => {
        sent.push(structuredClone(req));
        return answers.shift() ?? { kind: 'fallback', why: 'failure' };
      },
    };
    TestBed.configureTestingModule({
      imports: [LabVoicePage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: AppEnvironment, useValue: { showsDevelopment: () => true } }, { provide: VoiceTransport, useValue: transport }],
    });
    const fixture = TestBed.createComponent(LabVoicePage);
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel);
    const all = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];
    const settle = async () => {
      for (let k = 0; k < 3; k++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    const say = async (text: string) => {
      const box = q<HTMLTextAreaElement>('[data-voice="input"]')!;
      box.value = text;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      q<HTMLButtonElement>('[data-voice="send"]')!.click();
      await settle();
    };
    const click = async (el: HTMLElement) => {
      el.click();
      await settle();
    };
    return { fixture, root, q, all, say, click, sent };
  }

  const reply = (text: string, over: Partial<Extract<Shown, { kind: 'reply' }>> = {}): Shown => ({ kind: 'reply', scope: 'cs3', reply: text, close: false, keep: '', ...over });

  it('says where the words go, and offers the version without AI, before anything is written', async () => {
    const { q } = await mount([]);
    expect(q('[data-voice="privacy"]')!.textContent).toContain('Google’s Gemini');
    expect(q('[data-voice="privacy"]')!.textContent).toContain('We keep nothing');
    expect(q('[data-voice="no-ai"]')!.getAttribute('href')).toContain('cs_not_enough_to_go_on');
    expect(q('.safety')!.textContent).toContain('You can stop at any time');
    expect(q('[data-voice="relay"]')!.textContent).toContain('10 request(s) left');
  });

  it('marks every reply as AI-written, builds each turn on the conversation, and ends with something to keep', async () => {
    const { q, all, say, sent } = await mount([
      reply('You’ve been in watch-mode. Has it told you anything?'),
      reply('Watching shows they’re quieter, not why. What would you like to do with that?'),
      reply('That’s a clear step.', { close: true, keep: 'Watching can’t tell me; my colleague can.' }),
    ]);
    await say('A colleague seems distant. I’ve been in watch-mode.');
    expect(all('[data-voice="voice"]').length).toBe(1);
    expect(all('[data-voice="ai-mark"]').length).toBe(1);
    expect(q('[data-voice="privacy"]')).toBeNull();
    await say('More to wonder about.');
    await say('Maybe ask if we’re OK.');
    expect(sent.map((r) => r.turn)).toEqual([1, 2, 3]);
    expect(sent[2].messages.map((m) => m.who)).toEqual(['person', 'voice', 'person', 'voice', 'person']);
    expect(all('[data-voice="ai-mark"]').length).toBe(3);
    expect(q('[data-voice="keep"]')!.textContent).toContain('Watching can’t tell me; my colleague can.');
    expect(q('[data-voice="input"]')).toBeNull();
  });

  it('ends after three replies even if the last doesn’t close', async () => {
    const { q, say, sent } = await mount([reply('One?'), reply('Two?'), reply('Three.')]);
    await say('a');
    await say('b');
    await say('c');
    expect(sent.length).toBe(3);
    expect(q('[data-voice="input"]')).toBeNull();
    expect(q('[data-voice="end"]')!.textContent).toContain('end of this conversation');
  });

  it('lets one clarifying question through without using a turn', async () => {
    const { say, sent } = await mount([reply('Who didn’t text back?', { scope: 'unclear' }), reply('Has checking told you anything?'), reply('Ok.')]);
    await say('he didn’t text back');
    await say('my brother, since yesterday');
    await say('no');
    expect(sent.map((r) => [r.turn, r.clarified])).toEqual([
      [1, false],
      [1, true],
      [2, true],
    ]);
  });

  it('shows only its own safety wording for a heavy scope, and drops what was said', async () => {
    const { q, all, say, root } = await mount([{ kind: 'heavy' }]);
    await say('Words that point to danger.');
    expect(q('[data-voice="safety"]')!.textContent).toContain('talk to someone you trust or a support line');
    expect(all('[data-voice="voice"]').length).toBe(0);
    expect(root.textContent).not.toContain('Words that point to danger.');
    expect(q('[data-voice="input"]')).toBeNull();
  });

  it('offers the other exercise when what troubles them is what it means', async () => {
    const { q, say } = await mount([reply('It sounds like you know what happened.', { scope: 'cs1' })]);
    await say('I failed the exam. I know why. It means I’m useless.');
    expect(q('[data-voice="cs1"] a')!.getAttribute('href')).toContain('cs_other_readings');
    expect(q('[data-voice="input"]')).not.toBeNull();
  });

  it('falls back on a failed reply, can try again, and gives back a message that couldn’t be sent', async () => {
    const { q, all, say, click, sent } = await mount([{ kind: 'fallback', why: 'failure' }, reply('Here now.'), { kind: 'fallback', why: 'invalid' }]);
    await say('First.');
    expect(q('[data-voice="fallback"]')!.textContent).toContain('Something went wrong');
    expect(q('[data-voice="input"]')).toBeNull();
    await click(q<HTMLButtonElement>('[data-voice="retry"]')!);
    expect(all('[data-voice="voice"]').length).toBe(1);
    expect(sent[1].messages.length).toBe(1);
    await say('Too long, say.');
    expect(q('[data-voice="fallback"]')!.textContent).toContain('couldn’t be sent');
    expect(q<HTMLTextAreaElement>('[data-voice="input"]')!.value).toBe('Too long, say.');
    expect(all('[data-voice="person"]').length).toBe(1);
  });

  it('can be stopped at any time, and starts again with nothing kept', async () => {
    const { q, all, say, click } = await mount([reply('A question?')]);
    await say('Something happened.');
    await click(q<HTMLButtonElement>('[data-voice="stop"]')!);
    expect(q('[data-voice="end"]')!.textContent).toContain('You stopped here');
    await click(q<HTMLButtonElement>('[data-voice="again"]')!);
    expect(all('[data-voice="person"]').length).toBe(0);
    expect(q('[data-voice="privacy"]')).not.toBeNull();
  });

  it('works in Turkish', async () => {
    const { q, click } = await mount([]);
    await click(q<HTMLButtonElement>('.lang button[lang="tr"]')!);
    expect(q('[data-voice="privacy"]')!.textContent).toContain('Biz hiçbir şey saklamayız');
    expect(q('.wrap')!.getAttribute('lang')).toBe('tr');
    expect(q('label.ask')!.textContent).toContain('Bir arkadaşına anlatır gibi anlat');
  });

  it('saves nothing and sends nothing except through the relay', async () => {
    const { say } = await mount([reply('Ok?')]);
    localStorage.clear();
    sessionStorage.clear();
    await say('Something.');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    TestBed.inject(HttpTestingController).verify();
    const page = ['lab-voice-page', 'voice-flow', 'voice-text', 'voice'];
    const src = (await Promise.all(page.map((f) => readFile(`src/app/pages/lab/cs3-voice/${f}.ts`, 'utf-8')))).join('\n') as string;
    expect(src).not.toMatch(/CsStore|ApiService|HttpClient|localStorage|sessionStorage|indexedDB|fetch\(|console\./);
    const transport = (await readFile('src/app/pages/lab/cs3-voice/voice-transport.ts', 'utf-8')) as string;
    expect(transport.match(/fetch\(`\$\{RELAY_URL\}/g)!.length).toBe(2);
    expect(transport).not.toMatch(/localStorage|sessionStorage|console\./);
  });
});
