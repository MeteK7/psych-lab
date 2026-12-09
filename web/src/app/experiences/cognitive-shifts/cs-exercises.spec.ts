import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { SessionUpsert } from '../../api/types';
import { CHOOSE_SINK, KEEP_EVERYTHING, sinkFor } from '../../flow/result-sink';
import { SessionPage } from '../../flow/session-page';
import { Cs3SceneSource } from '../../scenes/cs3/source';
import { SCENE_SOURCE_OVERRIDE, VisualRequest } from '../../shared/visual';

// The three Cognitive shifts exercises, run through the session page as a person would.
// Everything a person writes is marked PRIVATE and must never appear in a saved record.

interface Run {
  fixture: ComponentFixture<SessionPage>;
  backend: HttpTestingController;
  bodies: SessionUpsert[];
}

/** CS3's real picture source, keeping every request it is asked: they must carry closed words only. */
class Asked extends Cs3SceneSource {
  readonly requests: VisualRequest[] = [];
  override resolve(request: VisualRequest) {
    this.requests.push(request);
    return super.resolve(request);
  }
}

function start(condition: string, mode = 'try', reveal?: string, sink = KEEP_EVERYTHING, source?: Asked): Run {
  TestBed.configureTestingModule({
    imports: [SessionPage],
    providers: [
      provideRouter([]),
      ...(source ? [{ provide: SCENE_SOURCE_OVERRIDE, useValue: source }] : []),
      provideHttpClient(),
      provideHttpClientTesting(),
      // These tests check the record each exercise makes; Try it then keeps only its metadata
      // (flow/result-sink.ts), which the last test here checks with the real sink.
      { provide: CHOOSE_SINK, useValue: () => sink },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap({ mode, condition, ...(reveal ? { reveal } : {}) }) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(SessionPage);
  return { fixture, backend: TestBed.inject(HttpTestingController), bodies: [] };
}

const root = (run: Run) => run.fixture.nativeElement as HTMLElement;

async function settle(run: Run): Promise<void> {
  for (let i = 0; i < 4; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await run.fixture.whenStable();
    for (const req of run.backend.match((r) => r.method === 'PUT')) {
      run.bodies.push(req.request.body as SessionUpsert);
      req.flush({});
    }
  }
}

function button(run: Run, text: string): HTMLButtonElement {
  const found = Array.from(root(run).querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
  if (!found) throw new Error(`No button "${text}"`);
  return found;
}

async function press(run: Run, text: string): Promise<void> {
  expect(button(run, text).disabled, `"${text}" is enabled`).toBe(false);
  button(run, text).click();
  await settle(run);
}

async function type(run: Run, input: HTMLInputElement, value: string): Promise<void> {
  input.value = value;
  input.dispatchEvent(new Event('input'));
  await run.fixture.whenStable();
}

async function check(run: Run, input: HTMLInputElement | null): Promise<void> {
  if (!input) throw new Error('No such option');
  input.click();
  await run.fixture.whenStable();
}

async function rate(run: Run, value: number): Promise<void> {
  for (const scale of Array.from(root(run).querySelectorAll('app-rating-scale fieldset'))) {
    scale.querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click();
  }
  await run.fixture.whenStable();
}

async function slide(run: Run, input: HTMLInputElement, value: number): Promise<void> {
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
  await run.fixture.whenStable();
}

/** Waits until the step's picture is drawn (its chunk loads on the first request). */
async function pictured(run: Run): Promise<void> {
  for (let i = 0; i < 50 && !root(run).querySelector('app-visual-slot figure'); i++) await settle(run);
  expect(root(run).querySelector('app-visual-slot figure app-vis-interactive'), 'the picture is drawn').not.toBeNull();
}

const heading = (run: Run) => root(run).querySelector('h2.progress')?.textContent?.trim();
const last = (run: Run) => run.bodies[run.bodies.length - 1];

describe('Cognitive shifts exercises', () => {
  afterEach(() => vi.restoreAllMocks());

  it('CS1 runs through its six screens, keeps own text private, and suggests a plan when it can be acted on', async () => {
    const run = start('cs_other_readings');
    await run.fixture.whenStable();
    expect(root(run).textContent).toContain('About 5 minutes.');
    await press(run, 'Begin');

    expect(heading(run)).toBe('Step 1 of 6: Your first reading');
    expect(root(run).textContent).toContain("They aren't for painful experiences");
    // "My own reading" is the last option; choosing it opens the field.
    expect(root(run).querySelector('app-card-pick legend')?.textContent).toBe(
      "What does it seem to say? Pick the reading that's closest, or write your own:",
    );
    const options = Array.from(root(run).querySelectorAll('app-card-pick .card-option')).map((o) => o.textContent?.trim());
    expect(options.at(-1)).toBe('My own reading');
    expect(root(run).querySelector('app-card-pick .own')).toBeNull();
    await check(run, root(run).querySelector('app-card-pick input[value="own"]'));
    expect(root(run).querySelector('app-card-pick .own span')?.textContent).toBe(
      "Write it in a few words (only you see this; it isn't saved)",
    );
    await type(run, root(run).querySelector<HTMLInputElement>('.own input')!, 'PRIVATE first reading');
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 2 of 6: How it feels now');
    expect(root(run).textContent).toContain('Your first reading: “PRIVATE first reading”');
    await rate(run, 7);
    await check(run, root(run).querySelector('input[name="cs1-control"][value="yes"]'));
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 3 of 6: Other ways to see it');
    expect(root(run).textContent).toContain('Lens 1 of 3: Other explanations');
    expect(root(run).querySelector('.lead')).toBeNull();
    await check(run, root(run).querySelector('app-card-pick input[type="radio"]'));
    await press(run, 'Next lens');
    expect(root(run).textContent).toContain("Lens 2 of 3: A friend's view");
    // The friend's perspective is set up before the question, so it can't read as feedback on an answer.
    const lead = Array.from(root(run).querySelectorAll('.lead'));
    expect(lead.map((p) => p.textContent)).toEqual([
      "Let's switch the perspective for a moment.",
      "Imagine a friend telling you they're experiencing the same everyday situation you described in Step 1 and interpreting it in exactly the same way you do.",
      'You might start by telling them:',
      "“It makes sense that this bothers you. That isn't something you need to talk yourself out of.”",
    ]);
    const pickArea = root(run).querySelector('app-card-pick')!;
    expect(lead.every((p) => p.compareDocumentPosition(pickArea) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(pickArea.querySelector('legend')?.textContent).toBe('What else would you say to them?');
    expect(pickArea.querySelectorAll('input[type="radio"]')).toHaveLength(5); // 4 cards and "my own"
    await press(run, 'Nothing comes to mind');
    expect(root(run).querySelector('.lead')).toBeNull();
    expect(root(run).querySelector('app-card-pick .own')).toBeNull(); // a new lens starts closed
    await check(run, root(run).querySelector('app-card-pick input[value="own"]'));
    await type(run, root(run).querySelector<HTMLInputElement>('.own input')!, 'PRIVATE lens reading');
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 4 of 6: Which readings fit?');
    expect(button(run, 'Next').disabled).toBe(true); // every reading placed first
    await check(run, root(run).querySelector('#place-first-fits'));
    await check(run, root(run).querySelector('#place-explain-partly'));
    await check(run, root(run).querySelector('#place-later-fits'));
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 5 of 6: Your first reading, looked at again');
    const reassess = root(run).textContent!;
    expect(reassess).toContain('In Step 1, this was your first reading: ‘PRIVATE first reading’');
    expect(reassess).toContain("You've now looked at other ways to see it and sorted which ones fit.");
    expect(reassess).toContain(
      "There's no right answer. These numbers don't have to go down, and they don't have to move together. Believing the reading just as much, or still finding it upsetting, is also valid.",
    );
    const scales = Array.from(root(run).querySelectorAll('app-rating-scale fieldset'));
    expect(scales.map((s) => s.querySelector('legend')?.textContent)).toEqual([
      'Thinking back to that first reading: how much do you believe it now?',
      'And how upsetting does it feel now?',
    ]);
    const rateOne = (scale: number, value: number) =>
      check(run, scales[scale].querySelector<HTMLInputElement>(`input[value="${value}"]`));
    // The comparison waits for both ratings, and uses the same words for any direction.
    const compared = () => root(run).querySelector('[role="status"]')?.textContent;
    expect(compared()).toBeUndefined();
    await rateOne(0, 4);
    expect(compared()).toBeUndefined();
    expect(button(run, 'Next').disabled).toBe(true);
    await rateOne(1, 9);
    expect(compared()).toContain('In Step 2 you rated your belief in it 7. Now you rate it 4.');
    expect(compared()).toContain('In Step 2 you rated how upsetting it felt 7. Now you rate it 9.');
    expect(compared()).toContain("It doesn't show whether the reading is right.");
    await rateOne(1, 7);
    expect(compared()).toContain('In Step 2 you rated how upsetting it felt 7. Now you rate it 7.');
    await rateOne(1, 4);
    await press(run, 'Next');
    expect(heading(run)).toBe("Step 6 of 6: What you're keeping");
    const close = root(run).textContent!;
    expect(close).toContain('It still feels like it fits.'); // own reading: acknowledged, not endorsed
    expect(close).not.toContain('sometimes the first reading is right');
    expect(close).toContain('planning a step might help more');
    await press(run, 'Finish');

    expect(root(run).textContent).toContain('Exercise complete');
    const plan = Array.from(root(run).querySelectorAll('a')).find((a) => a.textContent?.trim() === 'Plan your first step');
    expect(plan?.getAttribute('href')).toBe('/session?mode=try&condition=action_bridge');
    const back = Array.from(root(run).querySelectorAll('a')).find((a) => a.textContent?.includes('Back to'));
    expect(back?.textContent?.trim()).toBe('Back to Cognitive shifts');
    expect(back?.getAttribute('href')).toBe('/areas/cognitive-shifts');

    const saved = last(run);
    expect(saved.status).toBe('completed');
    expect(saved.mode).toBe('try');
    expect(saved.content_versions).toEqual({ 'cs-other-readings': '5' });
    expect(saved.steps?.map((s) => s.step)).toEqual([
      'cs1_first', 'cs1_feel_before', 'cs1_lenses', 'cs1_sort', 'cs1_feel_after', 'cs1_close',
    ]);
    expect(saved.ratings).toEqual({ cs1_belief_pre: 7, cs1_upset_pre: 7, cs1_belief_post: 4, cs1_upset_post: 4 });
    expect(saved.steps?.[2].result).toEqual({
      lenses: [
        { lens: 'explain', reading: 'harder' },
        { lens: 'friend', reading: null },
        { lens: 'later', reading: 'own' },
      ],
    });
    expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
  });

  it('CS1 keeps "sometimes the first reading is right" for a reading of the situation', async () => {
    const run = start('cs_other_readings');
    await run.fixture.whenStable();
    await press(run, 'Begin');
    await check(run, root(run).querySelector('app-card-pick input[value="always"]'));
    await press(run, 'Next');
    await rate(run, 5);
    await check(run, root(run).querySelector('input[name="cs1-control"][value="no"]'));
    await press(run, 'Next');
    for (let i = 0; i < 3; i++) await press(run, 'Nothing comes to mind');
    await check(run, root(run).querySelector('#place-first-fits'));
    await press(run, 'Next');
    await rate(run, 5);
    await press(run, 'Next');
    const close = root(run).textContent!;
    expect(close).toContain('sometimes the first reading is right');
    expect(close).not.toContain('planning a step');
    await press(run, 'Finish');
    expect(Array.from(root(run).querySelectorAll('a')).map((a) => a.textContent?.trim())).not.toContain('Plan your first step');
  });

  it('CS2 maps causes, notes a heavy map, and never saves the setback or causes', async () => {
    const run = start('cs_why_it_happened');
    await run.fixture.whenStable();
    expect(root(run).textContent).toContain('About 5 minutes.');
    await press(run, 'Begin');

    expect(heading(run)).toBe('Step 1 of 6: The setback');
    await type(run, root(run).querySelector<HTMLInputElement>('input[type="text"]')!, 'PRIVATE setback');
    await press(run, 'Next');
    await check(run, root(run).querySelector('app-card-pick input[value="not_good"]'));
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 3 of 6: Other possible causes');
    const boxes = root(run).querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    await check(run, boxes[0]);
    expect(button(run, 'Next').disabled).toBe(true); // at least three causes
    await type(run, root(run).querySelector<HTMLInputElement>('form.own input')!, 'PRIVATE cause');
    await press(run, 'Add');
    expect(root(run).textContent).toContain('3 causes so far.');
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 4 of 6: Place each cause');
    // The map's marks, as the numbers each lists; [n] is the cause being placed, in bold.
    const marks = () => {
      const byMark = new Map<string, string[]>();
      for (const t of Array.from(root(run).querySelectorAll<SVGElement>('figure text[data-vis-id*="-num-"]'))) {
        const [mark] = t.getAttribute('data-vis-id')!.split('-num-');
        const n = t.textContent!.trim();
        byMark.set(mark, [...(byMark.get(mark) ?? []), t.style.fontWeight === '700' ? `[${n}]` : n]);
      }
      return [...byMark.values()].map((numbers) => numbers.join(' '));
    };
    // The map loads on demand; wait for it as a person would.
    const mapShown = async () => {
      for (let i = 0; i < 50 && !root(run).querySelector('figure [data-vis-id="frame"]'); i++) await settle(run);
    };
    await mapShown();
    // Every cause starts in the middle: one mark lists them all, so the one being placed isn't hidden.
    expect(marks()).toEqual(['[1] 2 3']);
    for (let i = 0; i < 3; i++) {
      for (const slider of Array.from(root(run).querySelectorAll<HTMLInputElement>('input[type="range"]'))) {
        await slide(run, slider, 1);
      }
      await press(run, i < 2 ? 'Next cause' : 'Next');
      if (i === 0) expect(marks()).toEqual(['1', '[2] 3']);
    }

    expect(heading(run)).toBe('Step 5 of 6: What the map shows');
    const map = root(run).textContent!;
    expect(map).toContain("That's a heavy way to see it.");
    expect(map).toContain("Effort is one possible cause among many. It isn't the answer by default.");
    expect(root(run).querySelector('figure [role="img"]')?.getAttribute('aria-label')).toContain('Map of your causes');
    expect(root(run).querySelectorAll('.map-list li')).toHaveLength(3);
    // A cause that ends a sentence takes no colon; one that doesn't keeps it.
    const lines = Array.from(root(run).querySelectorAll('.map-list li')).map((li) => li.textContent!.trim());
    expect(lines[0]).toBe("I'm just not good at this. About me, lasting, affects everything");
    expect(lines[2]).toBe('PRIVATE cause: about me, lasting, affects everything');
    expect(lines.join(' ')).not.toContain('.:');
    // The heavy map shows all three causes, in one place, with nothing in bold.
    await mapShown();
    expect(marks()).toEqual(['1 2 3']);
    expect(root(run).querySelector('figure [data-vis-id="mark-2"]')).toBeNull();
    await check(run, root(run).querySelector('.add app-card-pick input[value="chance"]'));
    for (const slider of Array.from(root(run).querySelectorAll<HTMLInputElement>('.add input[type="range"]'))) {
      await slide(run, slider, 5);
    }
    await press(run, 'Add');
    expect(root(run).querySelectorAll('.map-list li')).toHaveLength(4);
    expect(marks()).toEqual(['1 2 3', '4']);
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 6 of 6: Anything to change?');
    const options = Array.from(root(run).querySelectorAll('input[name="cs2-change"]'));
    expect(options[0].parentElement?.textContent?.trim()).toBe('Chance'); // changeable causes first
    await check(run, options[0] as HTMLInputElement);
    await press(run, 'Finish');

    const saved = last(run);
    expect(saved.status).toBe('completed');
    expect(saved.content_versions).toEqual({ 'cs-why-it-happened': '2' });
    expect(saved.steps?.[3].result).toEqual({
      positions: [
        { cause: 'not_good', who: 1, time: 1, scope: 1 },
        { cause: 'preparation', who: 1, time: 1, scope: 1 },
        { cause: 'own', who: 1, time: 1, scope: 1 },
      ],
    });
    expect(saved.steps?.[5].result).toEqual({ chosen: { cause: 'chance', who: 5, time: 5, scope: 5 } });
    expect(Array.from(root(run).querySelectorAll('a')).map((a) => a.textContent?.trim())).toContain('Plan your first step');
    expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
  });

  it('CS3 checks which readings the facts could fit, then asks how to find out, keeping own text private', async () => {
    const asked = new Asked();
    const run = start('cs_not_enough_to_go_on', 'try', undefined, KEEP_EVERYTHING, asked);
    await run.fixture.whenStable();
    expect(root(run).textContent).toContain('About 4 minutes.');
    await press(run, 'Begin');

    expect(heading(run)).toBe('Step 1 of 5: An unclear situation');
    // No picture until a situation is selected; then what happened in it, at once, under the list.
    expect(root(run).querySelector('app-visual-slot')).toBeNull();
    const situations = () => root(run).querySelectorAll<HTMLInputElement>('input[name="cs3-situation"]');
    const shown = () => root(run).querySelector('app-visual-slot figure')?.getAttribute('aria-label');
    await check(run, situations()[1]);
    await pictured(run);
    expect(root(run).querySelector('fieldset.choice ~ app-visual-slot')).not.toBeNull();
    expect(shown()).toMatch(/^What happened, in the middle: A friend hasn't replied .* Around it, a closed space for what isn’t known\.$/);
    // Another situation, another picture; an own situation, none.
    await check(run, situations()[2]);
    for (let i = 0; i < 20 && !shown()?.includes('Your manager moves'); i++) await settle(run);
    expect(shown()).toMatch(/^What happened, in the middle: Your manager moves your weekly meeting/);
    await check(run, situations()[situations().length - 1]);
    expect(root(run).querySelector('app-visual-slot')).toBeNull();
    await check(run, situations()[1]);
    await pictured(run);
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 2 of 5: Your first reading');
    // The picture comes first, and shows what happened only.
    expect(root(run).querySelector('app-cs-not-enough .content > :first-child')?.tagName).toBe('APP-VISUAL-SLOT');
    await pictured(run);
    expect(root(run).querySelector('app-visual-slot figure')?.getAttribute('aria-label')).toMatch(/^What happened, in the middle: A friend hasn't replied/);
    // Announced once: the slot's figure carries the text alternative; the drawn figure inside is hidden from assistive technology.
    const labelled = Array.from(root(run).querySelectorAll('app-visual-slot [aria-label]')).filter((e) => !e.closest('[aria-hidden="true"]'));
    expect(labelled.map((e) => e.tagName)).toEqual(['FIGURE']);
    expect(root(run).querySelector('app-visual-slot app-vis-interactive')?.getAttribute('aria-hidden')).toBe('true');
    await check(run, root(run).querySelector('app-card-pick input[value="bothered"]'));
    expect(root(run).querySelector('app-rating-scale legend')?.textContent).toBe(
      'How sure are you that this reading is right?',
    );
    await rate(run, 8);
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 3 of 5: Could these explain it?');
    // The facts of the moment sit next to the question, with the person's reading under them.
    const facts = root(run).querySelector('section.facts')!;
    expect(facts.querySelector('h3')?.textContent).toBe('What happened');
    expect(facts.textContent).toContain("A friend hasn't replied to your message for a day.");
    expect(facts.textContent).toContain('Your reading: “Something I said bothered them a bit.”');
    const boxes = Array.from(root(run).querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(boxes).toHaveLength(5); // every other reading of the scenario, and "something I haven't thought of"
    expect(boxes.some((b) => b.checked)).toBe(false); // nothing is chosen in advance
    expect(root(run).querySelector('.note')).toBeNull(); // no verdict before the person has judged
    // Looking at a reading is its own group under the picture: every reading, the first one named in
    // words, "something else" last; looking never ticks anything.
    const looks = () => Array.from(root(run).querySelectorAll<HTMLButtonElement>('fieldset.look button'));
    expect(root(run).querySelector('fieldset.look legend')?.textContent).toBe('Look at a possibility');
    expect(looks().map((b) => b.textContent?.trim())).toEqual([
      "They've got a lot going on right now.",
      "They don't want to talk to me.",
      'They want to reply properly when they have time.',
      'Something I said bothered them a bit. · your first reading',
      'They saw it at a bad moment and forgot.',
      "Something I haven't thought of",
    ]);
    looks()[1].click();
    await settle(run);
    expect(looks()[1].getAttribute('aria-pressed')).toBe('true');
    expect(boxes.some((b) => b.checked)).toBe(false);
    await check(run, boxes[0]); // They've got a lot going on right now.
    await check(run, boxes[3]); // They saw it at a bad moment and forgot.
    await type(run, root(run).querySelector<HTMLInputElement>('form.own input')!, 'PRIVATE other reading');
    await press(run, 'Add');
    // The person's own reading can be looked at too: their words on the button only, never in the picture.
    expect(looks().map((b) => b.textContent?.trim()).slice(-2)).toEqual(['PRIVATE other reading', "Something I haven't thought of"]);
    looks().at(-2)!.click();
    await settle(run);
    await press(run, 'Done');
    // Done is replaced by Next, and the keyboard's place goes with it.
    expect(document.activeElement?.textContent?.trim()).toBe('Next');
    const note = root(run).querySelector('.note')!.textContent!;
    expect(note).toContain('What happened could fit 4 readings, including yours.');
    expect(note).toContain('These are possibilities, not information.');
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 4 of 5: Can you find out?');
    expect(root(run).textContent).toContain("Thinking it through tells you what's possible, not what happened.");
    await check(run, root(run).querySelector('input[name="cs3-find"][value="ask"]'));
    expect(root(run).querySelector('.note')?.textContent).toContain('One way to ask without assuming your reading');
    await press(run, 'Next');

    expect(heading(run)).toBe('Step 5 of 5: Your first reading, looked at again');
    const reassess = root(run).textContent!;
    expect(reassess).toContain('In Step 2, this was your first reading: ‘Something I said bothered them a bit.’');
    expect(reassess).toContain("You've now checked other explanations against what happened.");
    expect(reassess).toContain("There's no right answer. A lower rating isn't automatically better, and staying just as sure is also valid.");
    expect(root(run).querySelector('app-rating-scale legend')?.textContent).toBe(
      'Thinking back to that first reading: how sure are you now that it was right?',
    );
    expect(Array.from(root(run).querySelectorAll('.keep li')).map((li) => li.textContent)).toEqual([
      'Would what happened also fit another reading?',
      'What would actually tell me, and is it worth finding out?',
    ]);
    // The comparison appears only after rating, in the same neutral words for any direction.
    const compared = () => root(run).querySelector('[role="status"]')?.textContent;
    expect(compared()).toBeUndefined();
    expect(button(run, 'Finish').disabled).toBe(true);
    // The quiet picture waits for the rating too, and comes with the comparison, below the question.
    expect(root(run).querySelector('app-visual-slot')).toBeNull();
    await rate(run, 10);
    await settle(run);
    const slot = root(run).querySelector('app-visual-slot')!;
    expect(slot.previousElementSibling?.matches('.note[role="status"]')).toBe(true);
    expect(compared()).toContain('In Step 2 you rated it 8. Now you rate it 10.');
    await rate(run, 8);
    expect(compared()).toContain('In Step 2 you rated it 8. Now you rate it 8.');
    await rate(run, 4);
    expect(compared()).toContain('In Step 2 you rated it 8. Now you rate it 4.');
    expect(compared()).toContain("It doesn't show whether the reading is right.");
    await press(run, 'Finish');
    const plan = Array.from(root(run).querySelectorAll('a')).find((a) => a.textContent?.trim() === 'Plan your first step');
    expect(plan?.getAttribute('href')).toBe('/session?mode=try&condition=action_bridge');

    const saved = last(run);
    expect(saved.status).toBe('completed');
    expect(saved.content_versions).toEqual({ 'cs-not-enough': '5' });
    expect(saved.ratings).toEqual({ cs3_certainty_pre: 8, cs3_certainty_post: 4 });
    // Each pictured step records which picture was drawn, and nothing about looking.
    const drawn = 'scene:cs3.situation@1;theme:cognitive@2';
    expect(saved.steps?.[0].result).toEqual({ scenario: 'no_reply', visual_source: drawn });
    expect(saved.steps?.[1].result).toEqual({ first: 'bothered', visual_source: drawn });
    expect(saved.steps?.[2].result).toEqual({ fits: ['busy', 'forgot'], own_added: true, something_else: false, visual_source: drawn });
    expect(saved.steps?.[3].result).toEqual({ choice: 'ask', visual_source: drawn });
    expect(saved.steps?.[4].result).toEqual({ visual_source: drawn });
    expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
    // What the picture was asked: closed words only, never the person's.
    expect(JSON.stringify(asked.requests)).not.toContain('PRIVATE');
    expect(asked.requests.map((r) => r.facets)).toEqual([
      { situation: 'no_reply', phase: 'event' }, // Step 1, as each situation is selected
      { situation: 'meeting_moved', phase: 'event' },
      { situation: 'no_reply', phase: 'event' },
      { situation: 'no_reply', phase: 'event' }, // Step 2
      { situation: 'no_reply', phase: 'explore', own: 'none' },
      { situation: 'no_reply', phase: 'explore', own: 'none', look: 'dont_want' },
      { situation: 'no_reply', phase: 'explore', own: 'added', look: 'dont_want' },
      { situation: 'no_reply', phase: 'explore', own: 'added', look: 'own_added' },
      { situation: 'no_reply', phase: 'step', own: 'added' },
      { situation: 'no_reply', phase: 'step', own: 'added', find: 'ask' },
      { situation: 'no_reply', phase: 'close', own: 'added' },
    ]);
  });

  it('CS3 offers general readings for an own situation, and takes a lone first reading seriously', async () => {
    const run = start('cs_not_enough_to_go_on');
    await run.fixture.whenStable();
    await press(run, 'Begin');
    await check(run, Array.from(root(run).querySelectorAll<HTMLInputElement>('input[name="cs3-situation"]')).at(-1)!);
    await type(run, root(run).querySelector<HTMLInputElement>('input[type="text"]')!, 'PRIVATE situation');
    await press(run, 'Next');

    expect(root(run).querySelector('app-visual-slot')).toBeNull(); // no picture for a situation the person describes
    expect(root(run).querySelectorAll('app-card-pick .card-option')).toHaveLength(5); // 4 general readings and "my own"
    await check(run, root(run).querySelector('app-card-pick input[value="own"]'));
    await type(run, root(run).querySelector<HTMLInputElement>('.own input')!, 'PRIVATE first reading');
    await rate(run, 9);
    await press(run, 'Next');

    expect(root(run).querySelector('section.facts')?.textContent).toContain('PRIVATE situation'); // shown back, never saved
    expect(root(run).querySelector('fieldset.look')).toBeNull();
    await press(run, 'Done');
    expect(root(run).querySelector('.note')?.textContent).toContain('You think only your reading fits what happened.');
    await press(run, 'Next');

    await check(run, root(run).querySelector('input[name="cs3-find"][value="leave"]'));
    expect(root(run).querySelector('.note')?.textContent).toContain("Then the honest answer is: you don't know.");
    await press(run, 'Next');
    expect(root(run).textContent).toContain('In Step 2, this was your first reading: ‘PRIVATE first reading’'); // shown back, never saved
    await rate(run, 9);
    await press(run, 'Finish');
    expect(Array.from(root(run).querySelectorAll('a')).some((a) => a.textContent?.includes('Plan your first step'))).toBe(false);

    const saved = last(run);
    expect(saved.steps?.[2].result).toEqual({ fits: [], own_added: false, something_else: false });
    expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
  });

  describe('Change the camera angle (camera-angle-design.md §2, §9.9)', () => {
    const text = (run: Run) => root(run).textContent ?? '';
    const field = (run: Run, label: string) =>
      Array.from(root(run).querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type="text"], textarea')).find((f) =>
        (f.closest('label, app-text-area')?.textContent ?? '').includes(label),
      ) as HTMLInputElement;
    const box = (run: Run, label: string) =>
      Array.from(root(run).querySelectorAll<HTMLInputElement>('input[type="checkbox"], input[type="radio"]')).find(
        (i) => i.closest('label')?.textContent?.trim() === label,
      ) ?? null;

    async function moment(run: Run, rating: number): Promise<void> {
      await press(run, 'Begin');
      expect(heading(run)).toBe('Step 1 of 6: The moment');
      expect(text(run)).toContain("They aren't for painful experiences");
      await type(run, field(run, 'The moment, in a few words'), 'PRIVATE moment');
      await rate(run, rating);
    }

    it('steps back to the observer path: a "why" from the distance, what was noticed, and a plan when it can be acted on', async () => {
      const run = start('cs_camera_angle');
      await run.fixture.whenStable();
      await moment(run, 9);
      // At 8 or more, a note under the scale; it never blocks.
      expect(text(run)).toContain('This exercise is meant for smaller things.');
      await press(run, 'Next');

      expect(heading(run)).toBe('Step 2 of 6: Through your own eyes');
      // No figure yet: a drawn stranger would compete with the person's own picture.
      expect(root(run).querySelector('app-vis-viewpoint-slot, app-vis-instrument-slot')).toBeNull();
      // "Next" and "Skip this step" are two equal answers: neither is the filled one.
      for (const label of ['Next', 'Skip this step']) expect(button(run, label).classList.contains('primary')).toBe(false);
      await type(run, root(run).querySelector('textarea') as unknown as HTMLInputElement, 'PRIVATE own eyes');
      await press(run, 'Next');

      expect(heading(run)).toBe('Step 3 of 6: Step back');
      expect(text(run)).toContain("The drawing isn't your moment.");
      expect(text(run)).toContain('You can stay close.');
      expect(root(run).querySelector('app-vis-viewpoint-slot')).not.toBeNull();
      const slider = root(run).querySelector<HTMLInputElement>('input[type="range"]')!;
      expect(slider.value).toBe('0');
      await slide(run, slider, 2);
      expect(slider.getAttribute('aria-valuetext')).toBe('From across the room');
      expect(root(run).querySelector('output')?.textContent?.trim()).toBe('From across the room');
      await press(run, 'Next');

      expect(heading(run)).toBe('Step 4 of 6: From here');
      expect(root(run).querySelector('app-vis-instrument-slot')?.getAttribute('aria-label')).toMatch(/^From across the room/);
      expect(text(run)).toContain('Watch it happen to the person in the picture. Why do you think they felt the way they did?');
      expect(text(run)).toContain('What do you notice from here, if anything?');
      await type(run, root(run).querySelector('textarea') as unknown as HTMLInputElement, 'PRIVATE why');
      await check(run, box(run, 'What led up to it'));
      await check(run, box(run, 'Nothing looks different from here'));
      await type(run, field(run, 'Add your own'), 'PRIVATE own notice');
      await press(run, 'Next');

      expect(heading(run)).toBe('Step 5 of 6: Where you ended up');
      await check(run, box(run, 'A bit of both'));
      expect(text(run)).toContain('Any answer is fine.');
      expect(text(run)).not.toContain('Earlier you said');
      await rate(run, 4);
      expect(text(run)).toContain("Earlier you said 9; now you say 4. This isn't a score, and no direction is expected.");
      await check(run, box(run, 'Yes'));
      await press(run, 'Next');

      expect(heading(run)).toBe("Step 6 of 6: What you're keeping");
      for (const shown of ['PRIVATE moment', 'What led up to it', 'Nothing looks different from here', 'PRIVATE own notice', 'PRIVATE own eyes', 'PRIVATE why']) {
        expect(text(run)).toContain(shown);
      }
      expect(text(run)).toContain('lighter, the same or heavier');
      expect(text(run)).toContain("Stepping back doesn't change what happened");
      expect(text(run)).not.toContain('a complete way to do this exercise');
      expect(text(run)).toContain('Planning a step might help more');
      await press(run, 'Finish');
      expect(root(run).querySelector('a.primary-link')?.textContent?.trim()).toBe('Plan your first step');

      const saved = last(run);
      expect(saved.status).toBe('completed');
      expect(saved.ratings).toEqual({ cam_upset_pre: 9, cam_upset_post: 4 });
      expect(saved.steps?.map((s) => s.step)).toEqual(['cam_moment', 'cam_own_eyes', 'cam_step_back', 'cam_from_here', 'cam_now', 'cam_close']);
      expect(saved.steps?.[2].result).toMatchObject({ position: 2 });
      expect(saved.steps?.[3].result).toEqual({ noticed: ['led_up', 'nothing', 'own'] });
      expect(saved.steps?.[4].result).toEqual({ vantage: 'both', control: 'yes' });
      expect(saved.content_versions).toMatchObject({ 'cs-camera-angle': '1' });
      expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
    });

    it('lets the person skip going back in, and stay close: options only, no question, no writing, nothing missing', async () => {
      const run = start('cs_camera_angle');
      await run.fixture.whenStable();
      await moment(run, 3);
      expect(text(run)).not.toContain('This exercise is meant for smaller things.');
      await press(run, 'Next');

      // Typed, then skipped: the text isn't kept or shown back, and the record is the same as a blank Next.
      await type(run, root(run).querySelector('textarea') as unknown as HTMLInputElement, 'PRIVATE typed then skipped');
      await press(run, 'Skip this step');
      expect(last(run).steps?.[1]).toMatchObject({ step: 'cam_own_eyes', result: {} });

      expect(heading(run)).toBe('Step 3 of 6: Step back');
      await press(run, 'Next'); // stays at position 0

      expect(heading(run)).toBe('Step 4 of 6: From here');
      expect(root(run).querySelector('app-vis-instrument-slot')?.getAttribute('aria-label')).toMatch(/^Through your own eyes/);
      const legend = root(run).querySelector('legend')?.textContent?.trim();
      expect(legend).toBe('Looking at the moment through your own eyes:');
      expect(text(run)).not.toContain('?');
      expect(root(run).querySelectorAll('textarea, input[type="text"]')).toHaveLength(0);
      expect(text(run)).toContain('What I needed just then');
      expect(text(run)).toContain('Nothing looks different from here');
      await check(run, box(run, 'What I needed just then'));
      await press(run, 'Next');

      await check(run, box(run, 'Mostly through my own eyes'));
      await rate(run, 3);
      await check(run, box(run, 'No'));
      await press(run, 'Next');

      expect(text(run)).toContain('What I needed just then');
      expect(text(run)).not.toContain('PRIVATE typed then skipped');
      expect(text(run)).toContain("You looked at it again from your own view. That's a complete way to do this exercise.");
      expect(text(run)).not.toContain("Stepping back doesn't change what happened");
      expect(text(run)).not.toContain('Planning a step');
      await press(run, 'Finish');
      expect(root(run).querySelector('a.primary-link')).toBeNull();

      const saved = last(run);
      expect(saved.steps?.[2].result).toMatchObject({ position: 0 });
      expect(saved.steps?.[3].result).toEqual({ noticed: ['needed'] });
      expect(JSON.stringify(run.bodies)).not.toContain('PRIVATE');
    });

    it('never opens outside Try it', async () => {
      for (const [mode, reveal] of [['self_use', 'x'], ['dev', 'x'], ['try', 'x']] as const) {
        const run = start('cs_camera_angle', mode, reveal);
        await run.fixture.whenStable();
        expect(root(run).textContent).toContain('This exercise link is incomplete.');
        TestBed.resetTestingModule();
      }
    });
  });

  it('never opens outside Try it', async () => {
    for (const [mode, reveal] of [['self_use', 'x'], ['dev', 'x'], ['try', 'x']] as const) {
      const run = start('cs_other_readings', mode, reveal);
      await run.fixture.whenStable();
      expect(root(run).textContent).toContain('This exercise link is incomplete.');
      TestBed.resetTestingModule();
    }
  });

  it('in Try it, sends only that each exercise ran: no cards, places or ratings', async () => {
    for (const condition of ['cs_other_readings', 'cs_why_it_happened', 'cs_not_enough_to_go_on', 'cs_camera_angle']) {
      TestBed.resetTestingModule();
      const run = start(condition, 'try', undefined, sinkFor('try'));
      await run.fixture.whenStable();
      await press(run, 'Begin');
      const first = root(run).querySelector<HTMLInputElement>('input[type="radio"]');
      if (first) await check(run, first);
      const field = root(run).querySelector<HTMLInputElement>('input[type="text"], textarea');
      if (field) await type(run, field as HTMLInputElement, 'PRIVATE words');
      if (Array.from(root(run).querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Next' && !b.disabled)) {
        await press(run, 'Next');
      }
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      await press(run, 'Stop the exercise');
      expect(run.bodies.length, condition).toBeGreaterThan(1);
      for (const body of run.bodies) {
        expect(body.plan, condition).toBeNull();
        expect(body.ratings, condition).toBeNull();
        for (const step of body.steps ?? []) {
          // Try it keeps only when each step ran, and which picture it drew (flow/result-sink.ts).
          expect(Object.keys(step.result ?? {}).every((k) => k === 'during' || k === 'visual_source'), condition).toBe(true);
        }
      }
      expect(run.bodies.at(-1)?.status, condition).toBe('aborted');
      expect(JSON.stringify(run.bodies), condition).not.toContain('PRIVATE');
      vi.restoreAllMocks();
    }
  });
});

