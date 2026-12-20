import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CS_NOT_ENOUGH } from '../../../content';
import { SessionUpsert } from '../../api/types';
import { CHOOSE_SINK, KEEP_EVERYTHING, ResultSink, sinkFor } from '../../flow/result-sink';
import { SessionPage } from '../../flow/session-page';
import {
  Answers, Choice, Doing, NO_ANSWERS, aboutDoing, asksAgain, canGoByWhatTheyKnow, changeFollow, choice, composedSentence, happened, hasIdea, idea,
  known, leftOver, markedPhrases, note, ready, toggleChange, whatTheyDid,
} from './cs-not-enough-rules';
import { CsStore } from './cs-store';

/**
 * CS3 · Not enough to go on (v7): the fixed rules, then whole runs through the session page as a person
 * would go through them, including the three from the approved text (docs/cs3-v7-full-description.md §13).
 */
const TELLING = 'My colleague has been cold to me since Monday. I think I upset them.';
/** Someone with an idea they marked, who said it doesn't settle the question. */
const WITH_IDEA: Answers = { ...NO_ANSWERS, telling: TELLING, before: 8, marked: [4, 9, 10, 11, 12, 13], sorted: true, basis: 'points' };
const NO_IDEA: Answers = { ...NO_ANSWERS, telling: 'My manager moved our weekly meeting.', noIdea: true, sorted: true };

describe('Not enough to go on: the rules', () => {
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
    const f = CS_NOT_ENOUGH.doing.change_follow;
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
    for (const o of CS_NOT_ENOUGH.doing.options.filter((x) => x.phrase)) {
      expect(CS_NOT_ENOUGH.later.notice.own.replace('{doing}', o.phrase)).not.toContain('again again');
    }
  });

  it('asks for a second rating only with a first one and an idea', () => {
    expect(asksAgain(WITH_IDEA)).toBe(true);
    expect(asksAgain({ ...WITH_IDEA, before: null, noIdea: true })).toBe(false);
    expect(asksAgain({ ...WITH_IDEA, marked: [], hasUnmarkedIdea: false })).toBe(false);
  });

  it('never says at the end what their answers do not show, on any combination of answers', () => {
    const d = CS_NOT_ENOUGH.end.did;
    const some = (lines: string[], text: string) => lines.some((l) => l.startsWith(text.split('{')[0]) && l.endsWith(text.split('}').at(-1)!));
    let runs = 0;
    for (const base of [WITH_IDEA, NO_IDEA])
      for (const situation of [null, 'no_reply'])
        for (const basis of hasIdea(base) ? ['open', 'points', 'enough', 'cant_say'] : [null])
          for (const { id } of CS_NOT_ENOUGH.doing.options)
            for (const helped of id === 'none' ? [null] : CS_NOT_ENOUGH.doing.helped.map((h) => h.id))
              for (const want of ['upset', 'nothing'])
                for (const picked of CS_NOT_ENOUGH.find.choice.map((o) => o.id as Choice)) {
                  const a: Answers = { ...base, situation, basis, doing: id as Doing, doingOwn: 'x', helped, want, choice: picked };
                  const way = choice(a);
                  if (!way) continue;
                  runs++;
                  const lines = whatTheyDid(a);
                  const learned = helped === 'yes' && !situation;
                  expect(lines).toContain(hasIdea(a) ? d.separated : d.left_open);
                  expect(lines.includes(d.enough)).toBe(basis === 'enough');
                  expect(lines.includes(d.not_settled)).toBe((basis === 'open' || basis === 'points') && !learned);
                  expect(lines.includes(d.imagined)).toBe(!!situation && id !== 'none');
                  expect(lines.includes(d.imagined_getting_on)).toBe(!!situation && id === 'none');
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
    expect(ready('cs3_tell', { ...NO_ANSWERS, telling: 'x' })).toBe(false);
    expect(ready('cs3_tell', { ...NO_ANSWERS, telling: 'x', noIdea: true })).toBe(true);
    expect(ready('cs3_tell', { ...NO_ANSWERS, telling: '  ', before: 0 })).toBe(false);
    expect(ready('cs3_sort', { ...WITH_IDEA, sorted: false })).toBe(false);
    expect(ready('cs3_sort', { ...WITH_IDEA, basis: null })).toBe(false);
    expect(ready('cs3_sort', WITH_IDEA)).toBe(true);
    expect(ready('cs3_sort', NO_IDEA)).toBe(true);
    expect(ready('cs3_doing', { ...WITH_IDEA, doing: 'watch', helped: 'no' })).toBe(false);
    expect(ready('cs3_doing', { ...WITH_IDEA, doing: 'watch', change: ['do'], helped: 'no' })).toBe(true);
    expect(ready('cs3_doing', { ...NO_IDEA, doing: 'watch', helped: 'no' })).toBe(true);
    expect(ready('cs3_later', { ...NO_IDEA, doing: 'none', helps: 'can_ask', sentence: '' })).toBe(true);
  });
});

describe('Not enough to go on: whole runs through the exercise page', () => {
  let fixture: ComponentFixture<SessionPage>;
  let backend: HttpTestingController;
  let bodies: SessionUpsert[];
  /** Whether the server can be reached. */
  let online: boolean;
  const el = () => fixture.nativeElement as HTMLElement;
  const page = () => el().textContent!.replace(/\s+/g, ' ');
  const buttons = () => [...el().querySelectorAll('button')];
  const answers = () => fixture.debugElement.injector.get(CsStore).cs3();

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      for (const req of backend.match((r) => r.method === 'PUT')) {
        bodies.push(req.request.body as SessionUpsert);
        if (online) req.flush({});
        else req.error(new ProgressEvent('error'));
      }
    }
  }
  async function press(text: string): Promise<void> {
    const button = buttons().find((b) => b.textContent!.trim() === text);
    if (!button) throw new Error(`No button "${text}" in: ${page()}`);
    expect(button.disabled, text).toBe(false);
    button.click();
    await settle();
  }
  /** Chooses or ticks the option with this text; the last one, when a question above has the same answer. */
  async function choose(text: string): Promise<void> {
    const found = [...el().querySelectorAll('label')].filter((l) => l.textContent!.trim() === text).at(-1);
    if (!found) throw new Error(`No option "${text}" in: ${page()}`);
    found.querySelector('input')!.click();
    await settle();
  }
  async function fillIn(input: HTMLInputElement | HTMLTextAreaElement | null, text: string): Promise<void> {
    if (!input) throw new Error(`No such field in: ${page()}`);
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle();
  }
  const write = (field: string, text: string) => fillIn(el().querySelector<HTMLTextAreaElement>(`[data-cs3="${field}"]`), text);
  const writeOwn = (text: string) => fillIn(el().querySelector<HTMLInputElement>('.own input'), text);
  async function tap(...taps: string[]): Promise<void> {
    for (const text of taps) {
      [...el().querySelectorAll<HTMLButtonElement>('app-word-marks button')].find((b) => b.textContent === text)!.click();
      await settle();
    }
  }
  async function rate(n: number): Promise<void> {
    el().querySelector<HTMLInputElement>(`app-rating-scale input[value="${n}"]`)!.click();
    await settle();
  }
  const field = (name: string) => el().querySelector<HTMLTextAreaElement>(`[data-cs3="${name}"]`)!.value;
  const heading = () => el().querySelector('h2')!.textContent!.trim();
  const did = () => el().querySelector('[data-cs3="did"]')!.textContent;

  async function open(sink: ResultSink): Promise<void> {
    TestBed.configureTestingModule({
      imports: [SessionPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CHOOSE_SINK, useValue: () => sink },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ mode: 'try', condition: 'cs_not_enough_to_go_on' }) } } },
      ],
    });
    fixture = TestBed.createComponent(SessionPage);
    backend = TestBed.inject(HttpTestingController);
    bodies = [];
    online = true;
    await settle();
  }

  beforeEach(async () => {
    // The record the exercise makes, before Try it narrows it.
    await open(KEEP_EVERYTHING);
    await press('Begin');
  });

  it('runs "Watching for signs" as in the approved text', async () => {
    await write('telling', TELLING);
    await rate(8);
    await press('Next');
    expect(heading()).toBe('Step 2 of 6: What happened, and what you make of it');
    await tap('cold', 'I', 'think', 'upset', 'them.');
    // The second "I" too.
    el().querySelectorAll<HTMLButtonElement>('app-word-marks button')[11].click();
    await settle();
    await press('Done');
    expect(page()).toContain('You marked: “cold”, “I think I upset them”. That\'s what you make of it. It may well be right.');
    expect(field('happened')).toBe('My colleague has been to me since Monday.');
    await write('happened', 'Since Monday my colleague has answered me in a few words.');
    await write('know', 'We disagreed in last week\'s meeting.');
    expect(page()).toContain('In Step 1 you were 8 out of 10 sure.');
    await choose('It points to my idea, but doesn\'t settle it');
    await press('Next');

    await choose('Watching for signs: their tone, their words, how they look at me');
    expect(page()).not.toContain('Has doing this helped you');
    await choose('What I\'m doing about it');
    await choose('How I feel about it');
    expect(page()).toContain('So your idea may play a part both in what you do and in how it feels');
    await choose('Not really');
    expect(page()).toContain('Signs can be as open as what started it');
    await press('Next');

    await choose('Whether I did something wrong');
    await choose('What I do next');
    await choose('They are');
    expect(page()).not.toContain('Go by what I know');
    await choose('Ask them');
    await press('Next');

    await write('message', 'Why are you still angry about the meeting?');
    await press('Done');
    await tap('still', 'angry');
    await press('Done');
    expect(page()).toContain('They may hear that as something you\'ve already decided.');
    await write('message', 'I wondered whether it\'s about what I said. Is it?');
    expect(page()).not.toContain('You didn\'t mark anything');
    expect(page()).toContain('Read it once more as if someone had sent it to you');
    await choose('Today');
    await press('Next');

    expect(page()).toContain('You may notice yourself watching for signs again, about this or something else.');
    await choose('Listen to what they\'re saying');
    expect(field('sentence')).toBe(
      'When I notice myself watching for signs, I\'ll ask what I know, what I make of it, and whether this is helping. If it is, I can carry on. If it isn\'t, I\'ll listen to what they\'re saying.',
    );
    await rate(8);
    expect(page()).toContain('In Step 1 you said 8. Now you say 8.');
    await press('Finish');
    expect(did()).toBe(
      'You separated what happened from what you make of it. You judged that what you know doesn\'t settle the question. You noticed that watching for signs hasn\'t told you much so far. You prepared a way to ask.',
    );
    expect([...el().querySelectorAll('dt')].map((e) => e.textContent)).toEqual([
      'What happened', 'What else I know', 'What I make of it', 'What I\'d like to know', 'My next step', 'For the next time',
    ]);
    expect(page()).toContain('When: Today');
  });

  it('runs "Keeping some distance, with good reason": no alternative is asked for', async () => {
    await write('telling', 'A friend cancelled on me again. They don\'t care.');
    await rate(9);
    await press('Next');
    await tap('They', 'don\'t', 'care.');
    await press('Done');
    await choose('It supports my idea well enough to go on');
    await press('Next');
    await choose('Pulling back, or keeping some distance');
    await choose('Neither');
    await choose('That\'s not what it\'s for');
    expect(page()).toContain('That can be reason enough.');
    expect(page()).toContain('They may also notice it without knowing the reason.');
    await press('Next');
    await choose('Nothing, really. I can leave it as it is');
    expect(page()).not.toContain('If you found out, what would change?');
    expect(page()).toContain('Leave it as it is');
    await choose('Go by what I know');
    await press('Next');
    await write('go-what', 'Not make plans that depend on them for now.');
    await write('go-again', 'If they suggest something and keep to it.');
    await press('Next');
    expect(page()).not.toContain('what would you rather do?');
    expect(field('sentence')).toMatch(/If it is, I can carry on\.$/);
    await rate(9);
    await press('Finish');
    expect(did()).toBe(
      'You separated what happened from what you make of it. You judged that what you know supports your idea well enough to go on. You noticed that keeping some distance has another purpose for you. You decided what to do with what you know.',
    );
    expect(page()).not.toContain('What I\'d like to know');
  });

  it('runs "Already leaving it open": short, and nothing is made into a problem', async () => {
    await write('telling', 'My manager moved our weekly meeting and didn\'t say why.');
    await choose('I don\'t have a particular idea');
    await press('Next');
    await press('Done');
    expect(page()).toContain('Then there\'s nothing to separate');
    expect(page()).not.toContain('Taking everything you know together');
    await press('Next');
    await choose('Nothing much. I\'m getting on with things');
    expect(page()).not.toContain('Imagine you had no idea');
    expect(page()).not.toContain('Has doing this helped');
    await press('Next');
    await choose('Nothing, really. I can leave it as it is');
    expect(page()).toContain('Then you don\'t need to find out.');
    await press('Next');
    expect(el().querySelector('[data-cs3="dont-know"]')).toBeNull();
    await choose('Carry on as I am');
    await press('Next');
    await choose('I can ask if it starts to matter');
    expect(page()).not.toContain('How sure are you now?');
    await press('Finish');
    expect(did()).toBe('You described what happened, and left open what\'s behind it. You\'re getting on with things while it\'s still unclear. You decided to carry on without needing the answer.');
  });

  it('words an imagined situation as "would", and an example fills the field only when asked for', async () => {
    await press('A friend hasn\'t replied to your message for a day.');
    expect(el().querySelector('[data-cs3="examples"]')).toBeNull();
    await press('Show me examples');
    await press('“My friend hasn\'t answered since yesterday. They\'re probably swamped.”');
    expect(field('telling')).toBe('My friend hasn\'t answered since yesterday. They\'re probably swamped.');
    await rate(5);
    await press('Next');
    await press('Done');
    await choose('Yes');
    await write('idea', 'They are swamped.');
    expect(el().querySelector('[data-cs3="happened"]')).toBeNull();
    await choose('I can\'t say');
    await press('Next');
    expect(page()).toContain('What would you probably do?');
    await choose('Checking: my phone, when they were last online, what they posted');
    await choose('What I\'d do about it');
    expect(page()).toContain('Would doing this help you know more');
    await choose('Yes');
    expect(page()).toContain('Then it could be useful.');
    expect(el().querySelector('[data-cs3="learned"]')).toBeNull();
    await press('Next');
    await choose('What happens next');
    await choose('Nothing much');
    await choose('Time may show');
    expect(page()).toContain('What would you do?');
    expect(page()).not.toContain('Go by what I know');
    await choose('Wait, until a time I choose');
    await press('Next');
    await choose('Another time');
    await writeOwn('Sunday');
    await choose('I\'ll leave it open');
    await press('Next');
    expect(page()).toContain('You may notice yourself checking when something is unclear.');
    await choose('Nothing else. This is right for me');
    await rate(4);
    await press('Finish');
    expect(did()).toBe('You separated what happened from what you make of it. You looked at what you might do while something is unclear, and whether it would help. You set a time to come back to it.');
    expect(page()).toContain('Wait until: Sunday');
  });

  it('asks what gave them the idea when everything is marked, and keeps an edit when another word is marked', async () => {
    await write('telling', 'They hate me');
    await rate(10);
    await press('Next');
    await tap('They', 'hate', 'me');
    await press('Done');
    expect(page()).toContain('What did you see, hear or find out that gave you this idea?');
    expect(field('happened')).toBe('');
    await write('happened', 'They left early.');
    await tap('me');
    expect(field('happened')).toBe('They left early.');
  });

  it('marks every word between the start and the end of a quick drag, and hides Next until Done', async () => {
    await write('telling', TELLING);
    await rate(8);
    await press('Next');
    expect(buttons().some((b) => b.textContent!.trim() === 'Next')).toBe(false);
    const word = el().querySelectorAll('app-word-marks button');
    word[9].dispatchEvent(new PointerEvent('pointerdown', { button: 0, buttons: 1, bubbles: true }));
    word[13].dispatchEvent(new PointerEvent('pointerenter', { buttons: 1 }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    word[2].dispatchEvent(new PointerEvent('pointerenter', { buttons: 0 }));
    await settle();
    expect(answers().marked).toEqual([9, 10, 11, 12, 13]);
    await press('Done');
    expect(buttons().some((b) => b.textContent!.trim() === 'Next')).toBe(true);
  });

  it('takes "Choose something else" back to the choice, with everything still there', async () => {
    await write('telling', 'They were quiet.');
    await choose('I don\'t have a particular idea');
    await press('Next');
    await press('Done');
    await press('Next');
    await choose('Going over it again in my head');
    await choose('Yes');
    await write('learned', 'It was the same last time.');
    await press('Next');
    await choose('What they meant');
    await choose('Mostly how I feel');
    await choose('Something I can check');
    expect(page()).toContain('Go by what I know');
    await choose('Check something');
    await press('Next');
    await write('check-what', 'The minutes');
    await choose('Nothing I can think of');
    expect(page()).toContain('Then this may not be the place to look.');
    await press('Choose something else');
    expect(heading()).toBe('Step 4 of 6: Do you want to find out?');
    await choose('Leave it open, and carry on');
    await press('Next');
    expect(field('dont-know')).toBe('what they meant');
    await press('Show me examples');
    await write('can-do', 'say hello');
    await press('Next');
    await choose('Turn to something in front of me');
    await press('Finish');
    expect(page()).toContain('It was the same last time.');
    expect(page()).toContain('You noticed that going over it has told you something.');
  });

  /** The shortest way through, from Step 1 to the end. */
  async function shortRun(): Promise<void> {
    await write('telling', 'PRIVATE telling');
    await choose('I don\'t have a particular idea');
    await press('Next');
    await press('Done');
    await press('Next');
    await choose('Nothing much. I\'m getting on with things');
    await press('Next');
    await choose('Nothing, really. I can leave it as it is');
    await press('Next');
    await choose('Carry on as I am');
    await press('Next');
    await choose('Nothing in particular');
    await press('Finish');
  }

  it('records the situation\'s id, the choice and both ratings, and nothing the person wrote', async () => {
    await write('telling', 'PRIVATE telling');
    await rate(8);
    await press('Next');
    await tap('telling');
    await press('Done');
    await write('happened', 'PRIVATE happened');
    await write('know', 'PRIVATE know');
    await choose('I can\'t say');
    await press('Next');
    await choose('Something else');
    await writeOwn('PRIVATE doing');
    await choose('Neither');
    await choose('Yes');
    await write('learned', 'PRIVATE learned');
    await press('Next');
    await choose('Something else');
    await writeOwn('PRIVATE want');
    await choose('What I do next');
    await choose('They are');
    await choose('Ask them');
    await press('Next');
    // Going back and choosing again replaces the choice; the step isn't recorded twice.
    await press('Choose something else');
    await choose('Leave it open, and carry on');
    await press('Next');
    await write('can-do', 'PRIVATE can do');
    await press('Next');
    await choose('Something else');
    await writeOwn('PRIVATE rather');
    await rate(5);
    await press('Finish');

    const saved = bodies.at(-1)!;
    expect(saved.status).toBe('completed');
    expect(saved.content_versions).toEqual({ 'cs-not-enough': '7' });
    expect(saved.ratings).toEqual({ cs3_certainty_pre: 8, cs3_certainty_post: 5 });
    expect(saved.steps?.map((s) => [s.step, s.result])).toEqual([
      ['cs3_tell', { scenario: 'own' }],
      ['cs3_sort', {}],
      ['cs3_doing', {}],
      ['cs3_find_out', { choice: 'leave' }],
      ['cs3_step', {}],
      ['cs3_later', {}],
    ]);
    expect(JSON.stringify(bodies)).not.toContain('PRIVATE');
    // Shown back on the page only.
    expect(page()).toContain('PRIVATE can do');
  });

  it('keeps the note in view when the visit could not be recorded', async () => {
    online = false;
    await shortRun();
    expect(page()).toContain('Your answers couldn\'t be saved');
    expect(did()).toContain('You described what happened');
    expect(page()).toContain('PRIVATE telling');
  });

  it('shows no note when it was stopped', async () => {
    const asked = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await write('telling', 'They were quiet.');
    await press('Stop the exercise');
    expect(heading()).toBe('Exercise stopped');
    expect(el().querySelector('app-cs-not-enough-end')).toBeNull();
    asked.mockRestore();
  });

  it('copies the note only on request, and says so when it can\'t', async () => {
    await shortRun();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await press('Copy my note');
    await vi.waitFor(() => expect(page()).toContain('Copied.'));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('My next step: Carry on as I am');
    expect(writeText.mock.calls[0][0]).toContain('4. What can I do without knowing?');
    writeText.mockRejectedValue(new Error('no'));
    await press('Copy my note');
    await vi.waitFor(() => expect(page()).toContain('Couldn\'t copy.'));
  });
});

describe('Not enough to go on: the start page', () => {
  it('says what happens, how long it takes and what is kept, in the approved words', async () => {
    TestBed.configureTestingModule({
      imports: [SessionPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CHOOSE_SINK, useValue: sinkFor },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ mode: 'try', condition: 'cs_not_enough_to_go_on' }) } } },
      ],
    });
    const fixture = TestBed.createComponent(SessionPage);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Tell what happened, the way you\'d tell a friend.');
    expect(text).toContain(
      'About 8 minutes. Nothing you write or choose is saved. Only that you did this exercise, and when, is kept on this computer. You can stop at any time.',
    );
  });
});
