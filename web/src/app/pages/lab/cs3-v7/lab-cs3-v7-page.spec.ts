import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AppEnvironment } from '../../../shared/app-environment';
import { Cs3LabRunner } from '../cs3-v6/cs3-lab-runner';
import { CsNotEnoughV7 } from './cs-not-enough-v7';
import { LabCs3V7Page } from './lab-cs3-v7-page';
import {
  Answers, CS3_V7, Choice, Doing, NO_ANSWERS, aboutDoing, asksAgain, canGoByWhatTheyKnow, changeFollow, choice, composedSentence, happened, hasIdea,
  idea, known, leftOver, markedPhrases, note, ready, toggleChange, whatTheyDid,
} from './v7-rules';

/**
 * CS3 revised (v7) in the Lab: the fixed rules, then whole runs through the page, including the three
 * from the approved text.
 */
const TELLING = 'My colleague has been cold to me since Monday. I think I upset them.';
/** Someone with an idea they marked, who said it doesn't settle the question. */
const WITH_IDEA: Answers = { ...NO_ANSWERS, telling: TELLING, before: 8, marked: [4, 9, 10, 11, 12, 13], sorted: true, basis: 'points' };
const NO_IDEA: Answers = { ...NO_ANSWERS, telling: 'My manager moved our weekly meeting.', noIdea: true, sorted: true };

describe('Lab: CS3 revised, the rules', () => {
  it('shows marked words as they were written, neighbours together, and leaves the rest', () => {
    expect(markedPhrases(TELLING, WITH_IDEA.marked)).toEqual(['cold', 'I think I upset them']);
    expect(idea(WITH_IDEA)).toBe('“cold”, “I think I upset them”');
    expect(leftOver(TELLING, WITH_IDEA.marked)).toBe('My colleague has been to me since Monday.');
    expect(leftOver('They hate me!', [0, 1, 2])).toBe('');
    expect(happened({ ...WITH_IDEA, happened: ' They answered in a few words. ' })).toBe('They answered in a few words.');
  });

  it('knows an idea from marked words or from an answer, never from the text itself', () => {
    expect(hasIdea(WITH_IDEA)).toBe(true);
    expect(hasIdea({ ...WITH_IDEA, marked: [] })).toBe(false);
    expect(hasIdea({ ...WITH_IDEA, marked: [], hasUnmarkedIdea: true, ideaText: 'They are angry.' })).toBe(true);
    expect(hasIdea({ ...WITH_IDEA, marked: [], hasUnmarkedIdea: false, ideaText: 'They are angry.' })).toBe(false);
    expect(hasIdea(NO_IDEA)).toBe(false);
  });

  it('offers "Go by what I know" only with a well supported idea, or once they learned more', () => {
    expect(canGoByWhatTheyKnow(WITH_IDEA)).toBe(false);
    expect(canGoByWhatTheyKnow({ ...WITH_IDEA, basis: 'enough' })).toBe(true);
    expect(canGoByWhatTheyKnow({ ...WITH_IDEA, doing: 'others', helped: 'yes' })).toBe(true);
    expect(canGoByWhatTheyKnow({ ...WITH_IDEA, doing: 'none', helped: 'yes' })).toBe(false);
    // Imagining that it would help hasn't taught them anything.
    expect(canGoByWhatTheyKnow({ ...WITH_IDEA, situation: 'no_reply', doing: 'others', helped: 'yes' })).toBe(false);
    // A choice that is no longer offered doesn't count.
    expect(choice({ ...WITH_IDEA, want: 'meant', choice: 'go' })).toBeNull();
  });

  it('sends those who want to know nothing to "Leave it open", unless they can go by what they know', () => {
    const nothing = { ...WITH_IDEA, want: 'nothing' };
    expect(choice(nothing)).toBe('leave');
    expect(choice({ ...nothing, basis: 'enough' })).toBeNull();
    expect(choice({ ...nothing, basis: 'enough', choice: 'go' })).toBe('go');
    expect(choice({ ...nothing, basis: 'enough', choice: 'leave' })).toBe('leave');
    expect(choice({ ...nothing, basis: 'enough', choice: 'ask' })).toBeNull();
  });

  it('lets "what I do" and "how I feel" go together, and the other two stand alone', () => {
    expect(toggleChange(['do'], 'feel')).toEqual(['do', 'feel']);
    expect(toggleChange(['do', 'feel'], 'neither')).toEqual(['neither']);
    expect(toggleChange(['unsure'], 'do')).toEqual(['do']);
    expect(toggleChange(['do'], 'do')).toEqual([]);
    const f = CS3_V7.doing.change_follow;
    expect([['do'], ['feel'], ['feel', 'do'], ['neither'], ['unsure'], []].map((change) => changeFollow({ ...WITH_IDEA, change }))).toEqual([f.do, f.feel, f.both, f.neither, f.unsure, null]);
  });

  it('says something about what they do when it did not help, and always for distance and being extra nice', () => {
    const about = (doing: Doing, helped: string) => aboutDoing({ ...WITH_IDEA, doing, helped }) !== null;
    for (const doing of ['watch', 'replay', 'check', 'others', 'own'] as const) {
      expect(['yes', 'no', 'cant_tell', 'other'].map((helped) => about(doing, helped)), doing).toEqual([false, true, true, false]);
    }
    for (const doing of ['distance', 'nice'] as const) {
      expect(['yes', 'no', 'cant_tell', 'other'].every((helped) => about(doing, helped)), doing).toBe(true);
    }
  });

  it('puts the sentence for the next time together from their choices', () => {
    const start = 'When I notice myself watching for signs, I\'ll ask what I know, what I make of it, and whether this is helping. If it is, I can carry on.';
    const watching: Answers = { ...WITH_IDEA, doing: 'watch', helped: 'no' };
    expect(composedSentence(watching)).toBe('');
    expect(composedSentence({ ...watching, rather: 'listen to what they\'re saying' })).toBe(`${start} If it isn't, I'll listen to what they're saying.`);
    expect(composedSentence({ ...watching, rather: 'right' })).toBe(start);
    expect(composedSentence({ ...watching, rather: 'own', ratherOwn: 'go for a walk.' })).toBe(`${start} If it isn't, I'll go for a walk.`);
    expect(composedSentence({ ...watching, helped: 'other' })).toBe(start);
    expect(composedSentence({ ...NO_IDEA, doing: 'own', doingOwn: 'cleaning', helped: 'other' })).toBe('When I notice myself doing this again: “cleaning”, I\'ll ask what I know, and whether this is helping. If it is, I can carry on.');
    expect(composedSentence({ ...NO_IDEA, doing: 'none', helps: 'can_ask' })).toBe('When something is unclear, it helps me to remember: I can ask if it starts to matter.');
    expect(composedSentence({ ...NO_IDEA, doing: 'none', helps: 'nothing' })).toBe('');
  });

  it('never says "again" twice, whatever they do', () => {
    for (const o of CS3_V7.doing.options.filter((x) => x.phrase)) {
      expect(CS3_V7.later.notice.own.replace('{doing}', o.phrase)).not.toContain('again again');
    }
  });

  it('asks for a second rating only with a first one and an idea', () => {
    expect(asksAgain(WITH_IDEA)).toBe(true);
    expect(asksAgain({ ...WITH_IDEA, before: null, noIdea: true })).toBe(false);
    expect(asksAgain({ ...WITH_IDEA, marked: [], hasUnmarkedIdea: false })).toBe(false);
  });

  it('never says at the end what their answers do not show, on any combination of answers', () => {
    const d = CS3_V7.end.did;
    const some = (lines: string[], text: string) => lines.some((l) => l.startsWith(text.split('{')[0]) && l.endsWith(text.split('}').at(-1)!));
    let runs = 0;
    for (const base of [WITH_IDEA, NO_IDEA])
      for (const situation of [null, 'no_reply'])
        for (const basis of hasIdea(base) ? ['open', 'points', 'enough', 'cant_say'] : [null])
          for (const { id } of CS3_V7.doing.options)
            for (const helped of id === 'none' ? [null] : CS3_V7.doing.helped.map((h) => h.id))
              for (const want of ['upset', 'nothing'])
                for (const picked of CS3_V7.find.choice.map((o) => o.id as Choice)) {
                  const a: Answers = { ...base, situation, basis, doing: id as Doing, doingOwn: 'x', helped, want, choice: picked };
                  const way = choice(a);
                  if (!way) continue;
                  runs++;
                  const lines = whatTheyDid(a);
                  const learned = helped === 'yes' && !situation;
                  expect(lines).toContain(hasIdea(a) ? d.separated : d.left_open);
                  expect(lines.includes(d.enough)).toBe(basis === 'enough');
                  expect(lines.includes(d.not_settled)).toBe((basis === 'open' || basis === 'points') && !learned);
                  expect(lines.includes(d.imagined)).toBe(!!situation);
                  expect(some(lines, d.helped)).toBe(learned);
                  expect(some(lines, d.not_helped)).toBe(!situation && helped === 'no');
                  expect(some(lines, d.other_purpose)).toBe(!situation && helped === 'other');
                  expect(lines.includes(d.getting_on)).toBe(!situation && id === 'none');
                  expect(lines.includes(d.go)).toBe(way === 'go');
                  expect(lines.join(' ')).not.toMatch(/[{}]|undefined|null/);
                }
    expect(runs).toBeGreaterThan(500);
  });

  it('keeps only the lines they filled in, with what they learned and a changed "I don\'t know"', () => {
    expect(note({ ...NO_IDEA, doing: 'none', helps: 'nothing', want: 'nothing', carryOn: true })).toEqual([
      { label: 'What happened', text: 'My manager moved our weekly meeting.' },
      { label: 'My next step', text: 'Carry on as I am' },
    ]);
    const learned: Answers = { ...WITH_IDEA, know: 'We disagreed.', doing: 'others', helped: 'yes', learned: 'They slept badly.', want: 'upset', choice: 'leave', canDo: 'say hello' };
    expect(known(learned)).toEqual(['We disagreed.', 'They slept badly.']);
    const lines = (a: Answers) => Object.fromEntries(note(a).map((l) => [l.label, l.text]));
    expect(lines(learned)['What I\'d like to know']).toBe('Whether they\'re upset with me');
    expect(lines({ ...learned, dontKnow: 'why they were quiet' })['What I\'d like to know']).toBe('why they were quiet');
    expect(lines(learned)['My next step']).toBe('What I can still do, without knowing, is say hello');
  });

  it('waits for every question it shows, and lets an emptied sentence go', () => {
    expect(ready(1, { ...NO_ANSWERS, telling: 'x' })).toBe(false);
    expect(ready(1, { ...NO_ANSWERS, telling: 'x', noIdea: true })).toBe(true);
    expect(ready(1, { ...NO_ANSWERS, telling: '  ', before: 0 })).toBe(false);
    expect(ready(2, { ...WITH_IDEA, sorted: false })).toBe(false);
    expect(ready(2, { ...WITH_IDEA, basis: null })).toBe(false);
    expect(ready(2, WITH_IDEA)).toBe(true);
    expect(ready(2, NO_IDEA)).toBe(true);
    expect(ready(3, { ...WITH_IDEA, doing: 'watch', helped: 'no' })).toBe(false);
    expect(ready(3, { ...WITH_IDEA, doing: 'watch', change: ['do'], helped: 'no' })).toBe(true);
    expect(ready(3, { ...NO_IDEA, doing: 'watch', helped: 'no' })).toBe(true);
    expect(ready(6, { ...NO_IDEA, doing: 'none', helps: 'can_ask', sentence: '' })).toBe(true);
  });
});

describe('Lab: CS3 revised, on the page', () => {
  let fixture: ComponentFixture<CsNotEnoughV7>;
  const el = () => fixture.nativeElement as HTMLElement;
  const page = () => el().textContent!.replace(/\s+/g, ' ');
  const buttons = () => [...el().querySelectorAll('button')];

  function press(text: string): void {
    const button = buttons().find((b) => b.textContent!.trim() === text);
    if (!button) throw new Error(`No button "${text}" in: ${page()}`);
    expect(button.disabled, text).toBe(false);
    button.click();
    fixture.detectChanges();
  }
  /** Chooses or ticks the option with this text; the last one, when a question above has the same answer. */
  function choose(text: string): void {
    const found = [...el().querySelectorAll('label')].filter((l) => l.textContent!.trim() === text).at(-1);
    if (!found) throw new Error(`No option "${text}" in: ${page()}`);
    found.querySelector('input')!.click();
    fixture.detectChanges();
  }
  function write(field: string, text: string): void {
    const input = el().querySelector<HTMLTextAreaElement>(`[data-v7="${field}"]`);
    if (!input) throw new Error(`No field "${field}" in: ${page()}`);
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  function writeOwn(text: string): void {
    const input = el().querySelector<HTMLInputElement>('.own input')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  function tap(...taps: string[]): void {
    for (const text of taps) {
      [...el().querySelectorAll<HTMLButtonElement>('app-word-marks button')].find((b) => b.textContent === text)!.click();
      fixture.detectChanges();
    }
  }
  function rate(n: number): void {
    el().querySelector<HTMLInputElement>(`app-rating-scale input[value="${n}"]`)!.click();
    fixture.detectChanges();
  }
  const field = (name: string) => el().querySelector<HTMLTextAreaElement>(`[data-v7="${name}"]`)!.value;
  const heading = () => el().querySelector('h2')!.textContent;
  const did = () => el().querySelector('[data-v7="did"]')!.textContent;

  beforeEach(() => {
    fixture = TestBed.createComponent(CsNotEnoughV7);
    fixture.autoDetectChanges();
    press('Begin');
  });

  it('runs "Watching for signs" as in the approved text', () => {
    write('telling', TELLING);
    rate(8);
    press('Next');
    expect(heading()).toBe('Step 2 of 6: What happened, and what you make of it');
    tap('cold', 'I', 'think', 'upset', 'them.');
    // The second "I" too.
    el().querySelectorAll<HTMLButtonElement>('app-word-marks button')[11].click();
    fixture.detectChanges();
    press('Done');
    expect(page()).toContain('You marked: “cold”, “I think I upset them”. That\'s what you make of it. It may well be right.');
    expect(field('happened')).toBe('My colleague has been to me since Monday.');
    write('happened', 'Since Monday my colleague has answered me in a few words.');
    write('know', 'We disagreed in last week\'s meeting.');
    expect(page()).toContain('In Step 1 you were 8 out of 10 sure.');
    choose('It points to my idea, but doesn\'t settle it');
    press('Next');

    choose('Watching for signs: their tone, their words, how they look at me');
    expect(page()).not.toContain('Has doing this helped you');
    choose('What I\'m doing about it');
    choose('How I feel about it');
    expect(page()).toContain('So your idea may play a part both in what you do and in how it feels');
    choose('Not really');
    expect(page()).toContain('Signs can be as open as what started it');
    press('Next');

    choose('Whether I did something wrong');
    choose('What I do next');
    choose('They are');
    expect(page()).not.toContain('Go by what I know');
    choose('Ask them');
    press('Next');

    write('message', 'Why are you still angry about the meeting?');
    press('Done');
    tap('still', 'angry');
    press('Done');
    expect(page()).toContain('They may hear that as something you\'ve already decided.');
    write('message', 'I wondered whether it\'s about what I said. Is it?');
    expect(page()).not.toContain('You didn\'t mark anything');
    expect(page()).toContain('Read it once more as if someone had sent it to you');
    choose('Today');
    press('Next');

    expect(page()).toContain('You may notice yourself watching for signs again, about this or something else.');
    choose('Listen to what they\'re saying');
    expect(field('sentence')).toBe(
      'When I notice myself watching for signs, I\'ll ask what I know, what I make of it, and whether this is helping. If it is, I can carry on. If it isn\'t, I\'ll listen to what they\'re saying.',
    );
    rate(8);
    expect(page()).toContain('In Step 1 you said 8. Now you say 8.');
    press('Finish');
    expect(did()).toBe(
      'You separated what happened from what you make of it. You judged that what you know doesn\'t settle the question. You noticed that watching for signs hasn\'t told you much so far. You prepared a way to ask.',
    );
    expect([...el().querySelectorAll('dt')].map((e) => e.textContent)).toEqual([
      'What happened', 'What else I know', 'What I make of it', 'What I\'d like to know', 'My next step', 'For the next time',
    ]);
    expect(page()).toContain('When: Today');
  });

  it('runs "Keeping some distance, with good reason": no alternative is asked for', () => {
    write('telling', 'A friend cancelled on me again. They don\'t care.');
    rate(9);
    press('Next');
    tap('They', 'don\'t', 'care.');
    press('Done');
    choose('It supports my idea well enough to go on');
    press('Next');
    choose('Pulling back, or keeping some distance');
    choose('Neither');
    choose('That\'s not what it\'s for');
    expect(page()).toContain('That can be reason enough.');
    expect(page()).toContain('They may also notice it without knowing the reason.');
    press('Next');
    choose('Nothing, really. I can leave it as it is');
    expect(page()).not.toContain('If you found out, what would change?');
    expect(page()).toContain('Leave it as it is');
    choose('Go by what I know');
    press('Next');
    write('go-what', 'Not make plans that depend on them for now.');
    write('go-again', 'If they suggest something and keep to it.');
    press('Next');
    expect(page()).not.toContain('what would you rather do?');
    expect(field('sentence')).toMatch(/If it is, I can carry on\.$/);
    rate(9);
    press('Finish');
    expect(did()).toBe(
      'You separated what happened from what you make of it. You judged that what you know supports your idea well enough to go on. You noticed that keeping some distance has another purpose for you. You decided what to do with what you know.',
    );
    expect(page()).not.toContain('What I\'d like to know');
  });

  it('runs "Already leaving it open": short, and nothing is made into a problem', () => {
    write('telling', 'My manager moved our weekly meeting and didn\'t say why.');
    choose('I don\'t have a particular idea');
    press('Next');
    press('Done');
    expect(page()).toContain('Then there\'s nothing to separate');
    expect(page()).not.toContain('Taking everything you know together');
    press('Next');
    choose('Nothing much. I\'m getting on with things');
    expect(page()).not.toContain('Imagine you had no idea');
    expect(page()).not.toContain('Has doing this helped');
    press('Next');
    choose('Nothing, really. I can leave it as it is');
    expect(page()).toContain('Then you don\'t need to find out.');
    press('Next');
    expect(el().querySelector('[data-v7="dont-know"]')).toBeNull();
    choose('Carry on as I am');
    press('Next');
    choose('I can ask if it starts to matter');
    expect(page()).not.toContain('How sure are you now?');
    press('Finish');
    expect(did()).toBe('You described what happened, and left open what\'s behind it. You\'re getting on with things while it\'s still unclear. You decided to carry on without needing the answer.');
  });

  it('words an imagined situation as "would", and an example fills the field only when asked for', () => {
    press('A friend hasn\'t replied to your message for a day.');
    expect(el().querySelector('[data-v7="examples"]')).toBeNull();
    press('Show me examples');
    press('“My friend hasn\'t answered since yesterday. They\'re probably swamped.”');
    expect(field('telling')).toBe('My friend hasn\'t answered since yesterday. They\'re probably swamped.');
    rate(5);
    press('Next');
    press('Done');
    choose('Yes');
    write('idea', 'They are swamped.');
    expect(el().querySelector('[data-v7="happened"]')).toBeNull();
    choose('I can\'t say');
    press('Next');
    expect(page()).toContain('What would you probably do?');
    choose('Checking: my phone, when they were last online, what they posted');
    choose('What I\'d do about it');
    expect(page()).toContain('Would doing this help you know more');
    choose('Yes');
    expect(page()).toContain('Then it could be useful.');
    expect(el().querySelector('[data-v7="learned"]')).toBeNull();
    press('Next');
    choose('What happens next');
    choose('Nothing much');
    choose('Time may show');
    expect(page()).toContain('What would you do?');
    expect(page()).not.toContain('Go by what I know');
    choose('Wait, until a time I choose');
    press('Next');
    choose('Another time');
    writeOwn('Sunday');
    choose('I\'ll leave it open');
    press('Next');
    expect(page()).toContain('You may notice yourself checking when something is unclear.');
    choose('Nothing else. This is right for me');
    rate(4);
    press('Finish');
    expect(did()).toBe('You separated what happened from what you make of it. You looked at what you might do while something is unclear, and whether it would help. You set a time to come back to it.');
    expect(page()).toContain('Wait until: Sunday');
  });

  it('asks what gave them the idea when everything is marked, and keeps an edit when another word is marked', () => {
    write('telling', 'They hate me');
    rate(10);
    press('Next');
    tap('They', 'hate', 'me');
    press('Done');
    expect(page()).toContain('What did you see, hear or find out that gave you this idea?');
    expect(field('happened')).toBe('');
    write('happened', 'They left early.');
    tap('me');
    expect(field('happened')).toBe('They left early.');
  });

  it('marks every word between the start and the end of a quick drag, and hides Next until Done', () => {
    write('telling', TELLING);
    rate(8);
    press('Next');
    expect(buttons().some((b) => b.textContent!.trim() === 'Next')).toBe(false);
    const word = el().querySelectorAll('app-word-marks button');
    word[9].dispatchEvent(new PointerEvent('pointerdown', { button: 0, buttons: 1, bubbles: true }));
    word[13].dispatchEvent(new PointerEvent('pointerenter', { buttons: 1 }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    word[2].dispatchEvent(new PointerEvent('pointerenter', { buttons: 0 }));
    fixture.detectChanges();
    expect(fixture.componentInstance.a().marked).toEqual([9, 10, 11, 12, 13]);
    press('Done');
    expect(buttons().some((b) => b.textContent!.trim() === 'Next')).toBe(true);
  });

  it('takes "Choose something else" back to the choice, with everything still there', () => {
    write('telling', 'They were quiet.');
    choose('I don\'t have a particular idea');
    press('Next');
    press('Done');
    press('Next');
    choose('Going over it again in my head');
    choose('Yes');
    write('learned', 'It was the same last time.');
    press('Next');
    choose('What they meant');
    choose('Mostly how I feel');
    choose('Something I can check');
    expect(page()).toContain('Go by what I know');
    choose('Check something');
    press('Next');
    write('check-what', 'The minutes');
    choose('Nothing I can think of');
    expect(page()).toContain('Then this may not be the place to look.');
    press('Choose something else');
    expect(heading()).toBe('Step 4 of 6: Do you want to find out?');
    choose('Leave it open, and carry on');
    press('Next');
    expect(field('dont-know')).toBe('what they meant');
    press('Show me examples');
    write('can-do', 'say hello');
    press('Next');
    choose('Turn to something in front of me');
    press('Finish');
    expect(page()).toContain('It was the same last time.');
    expect(page()).toContain('You noticed that going over it has told you something.');
  });

  it('can be stopped on every step, and starts again empty', () => {
    write('telling', 'They were quiet.');
    press('Stop the exercise');
    expect(heading()).toBe('Exercise stopped');
    press('Start again');
    press('Begin');
    expect(field('telling')).toBe('');
  });

  it('copies the note only on request, and says so when it can\'t', async () => {
    fixture.componentInstance.a.set({ ...NO_IDEA, doing: 'none', helps: 'nothing', want: 'nothing', carryOn: true });
    const inner = fixture.componentInstance as unknown as { place: { set(p: string): void } };
    inner.place.set('end');
    fixture.detectChanges();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    expect(writeText).not.toHaveBeenCalled();
    press('Copy my note');
    await vi.waitFor(() => expect(page()).toContain('Copied.'));
    expect(writeText.mock.calls[0][0]).toContain('My next step: Carry on as I am');
    writeText.mockRejectedValue(new Error('no'));
    press('Copy my note');
    await vi.waitFor(() => expect(page()).toContain('Couldn\'t copy.'));
  });
});

describe('Lab: the CS3 page with both versions', () => {
  async function open(development: boolean) {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    await TestBed.configureTestingModule({
      imports: [LabCs3V7Page],
      providers: [provideRouter([]), { provide: AppEnvironment, useValue: { showsDevelopment: () => development } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(LabCs3V7Page);
    fixture.detectChanges();
    return { fixture, send };
  }
  afterEach(() => vi.unstubAllGlobals());

  it('opens on the revised version and runs the live one beside it, sending nothing', async () => {
    const { fixture, send } = await open(true);
    expect(fixture.debugElement.query(By.directive(CsNotEnoughV7))).not.toBeNull();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-v7="current"]')!.click();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(CsNotEnoughV7))).toBeNull();
    expect(fixture.debugElement.query(By.directive(Cs3LabRunner)).componentInstance.version()).toBe('current');
    expect(send).not.toHaveBeenCalled();
  });

  it('is in the development build only', async () => {
    const { fixture } = await open(false);
    expect(fixture.debugElement.query(By.directive(CsNotEnoughV7))).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('development build only');
  });
});
