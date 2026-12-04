# CS3 in one scene: Stage 1a review (2026-12-03)

**Covers:** Stage 1a, one working **in-place** direction for "Your manager moves your weekly meeting without saying why", through CS3's Steps 2–5, beside the existing side-by-side stage as a baseline.
**Where:** the Lab page `/lab/cs3` (development build only). It records nothing.
**Status:** for your review. Stage 1b (both scenarios) waits for it.

Screenshots are in [`cs3-stage-1a/`](cs3-stage-1a/). Each was taken in the browser at an unscaled 800-pixel width. For capture only, the page layout was stacked into one column and reduced motion was emulated; how and why is under **How the evidence was taken**.

## What was built

| File | What it is |
|---|---|
| `web/src/app/pages/lab/stage/semantic/cs3-meanings.ts` | The situation as meaning only: elements, statements with commitments, and one reading per CS3 explanation. Its words are CS3's reviewed content, by key. |
| `web/src/app/pages/lab/stage/in-place.ts` | The in-place composer. It is domain-neutral (it passes the domain-word audit) and holds no scenario ids. What happened is drawn from established statements only. Each reading is drawn from its own statements, by predicate rules, around the event. |
| `web/src/app/pages/lab/cs3/cs3-flow.ts` | What the page shows at each point of Steps 2–5, as plain functions. |
| `web/src/app/pages/lab/cs3/lab-cs3-page.ts` | The Lab page: CS3's own controls (`CardPick`, `RatingScale`, tick boxes, find-out options) and CS3's own wording, with the picture beside them. Route `lab/cs3` (`app.routes.ts`). |
| `in-place.spec.ts`, `lab-cs3-page.spec.ts` | 46 checks (listed under **Integrity checks**). |

**Unchanged:**
- CS3 (`experiences/cognitive-shifts/*`) and its content JSON;
- P4 (`pages/lab/study/cases.ts`);
- the S12 contract and the `shared/visual` public API;
- the existing stage (`stage.ts`) and the generator (`semantic/depict.ts`).

There was no paid request, no artwork generation and no git operation.

## Verification

- **Final run:** the full web suite (`npx ng test --watch=false`) passes, 1700 tests in 103 files, after all fixes below.
- **Browser:** every state was walked and captured in the browser, by mouse and by keyboard.
- **Not verified:** live motion (see the next section) and measured contrast ratios.

## How the evidence was taken

- **Size.** The Browser pane scales anything wider than 800 px down for screenshots, which drops the scene's fine dotted lines. Captures were therefore taken at an unscaled 800-px viewport, with the page's two columns stacked into one by a style injected in the browser. That style is not in the code. Page-context shots (controls beside the picture) are the full screenshots.
- **Motion.** The Claude window wasn't on screen during this session, so the page got no animation frames at all (0 in a 1-second measurement). Live transitions therefore couldn't be observed. Each screenshot forces a single frame, which made early captures show cross-fades frozen half-way.
  - Clean state captures were taken with reduced motion emulated (`matchMedia` overridden in the page, with the figure re-created).
  - That doubles as the reduced-motion check: with it on, a change of explanation is complete within 150 ms, with no animation frame.
- **Not verified:** how the transitions look and feel at full motion. That needs a look in a visible window.

## Each state, and what a person should understand from it without explanation

All are in-place, light scheme, drawn objects, unless the file name says otherwise.

| # | State | What a person should understand |
|---|---|---|
| 01 | Step 2: what happened only | The meeting has been taken out of its usual day, which is now empty. You and your manager are there, and your manager left a speech bubble empty: no reason given. Nothing else is shown. |
| 02 | Step 3, before looking at anything | The same scene, now with six equal dots: there are several possible explanations, and none is shown yet. |
| 03 | Step 3 · "Something else had to go in that slot." | Something else, dotted (possible), sits in the empty day the meeting left. |
| 04 | Step 3 · "Something bad is coming for me." | Something unknown and empty, outside what happened, on your side, with a dotted lead toward you. |
| 05 | Step 3 · "They want a time when they can give it proper attention." | The moved meeting has more room around it, dotted. |
| 06 | Step 3 · "They're under pressure from above." | Someone higher up (open, possible) beside your manager, with things coming down toward them. |
| 07 | Step 3 · "My project isn't their priority this week." | A row of other things placed ahead of the meeting. |
| 08 | Step 3 · "Something I haven't thought of" | An open, empty figure: something not yet known. |
| 09 | Step 3 · the viewer's own added reading | The same open figure, named with the viewer's own words (synthetic text). Seven equal dots. |
| 10 | Step 4, before choosing | What happened, with the six equal dots. Nothing has been resolved. |
| 11 | Step 4 · "I'll ask them" | Your own question, in a dashed bubble at your side (a step not yet taken). Nothing around has changed. |
| 12 | Step 4 · "I'll check something myself" | Something small in your hand, dashed. |
| 13 | Step 4 · "I'll wait…" | A dashed clock on your side. |
| 14 | Step 4 · "I'll leave it…" | Nothing is added. The picture is the same as before choosing; only the text alternative says it. |
| 15 | Step 5, before the rating | No picture: a quiet placeholder until the rating is given. |
| 16 | Step 5, after the rating | The scene with the equal dots, and nothing about the ratings. The comparison is CS3's own text below the scale. |
| 17–18 | Dark scheme (pressure, slot) | The same scenes in dark. The dotted lines and labels stay visible. |
| 19 | Approved artwork (pressure) | The approved figures as the two people. The possible person is the same art, open (dotted). |
| 20–21 | Baseline, side by side (pressure, slot) | See **The baseline** below. |
| 22–23 | Before fixes | The two defects this review found and fixed (see **Defects found and fixed**). |

## Integrity checks (from your decisions and the plan)

Each line says how it was checked: by test, in the browser, or both.

- **Q1, looking versus ticking.**
  - The look buttons are a separate group, by the picture, each a native `<button aria-pressed>` named by its reading's text.
  - In the browser, by keyboard: pressing a look button left every tick unchanged, and ticking a box left what is shown unchanged. A test walks the same.
- **Q2, all readings explorable.**
  - All five readings plus "Something I haven't thought of" can be looked at, as can the viewer's own readings once written.
  - The first reading is marked in text only ("· your first reading" on its button). It isn't looked at first by default: Step 3 opens with none shown.
  - Every reading gets the same mark (test).
- **Q3, no minds shown as known.**
  - There are no thought bubbles, faces or expressions. Everything an explanation adds is dotted.
  - A test now requires every figure an explanation adds to be open, never drawn like the people who are there. That test came from defect 2 below.
- **Q4, direction-neutral.** The meeting is drawn lifted above its old day, with nothing placed earlier or later. A test checks the "not put earlier or later" rule. P4 and the contract are untouched.
- **What happened is identical in every state** (test, all 20 states). It cites only reported or implied statements (test).
- **No explanation before Step 2's rating.**
  - In Step 2 the figure has no marks, no note and nothing around the event (test, and screenshot 01).
  - In the baseline the stage always shows its "possibilities" note. That is how the baseline is built, and the test allows it there only.
- **Step 4 reveals nothing.** A step draws no reading content and no ring on any mark (test, screenshots 11–14).
- **Step 5.**
  - The frame appears only after the rating (test, and both a mouse and a keyboard walk).
  - Nothing in the frame refers to the ratings (screenshot 16).
- **Nothing recorded.**
  - The page can't reach CS3's store: it is provided by the exercise, and injecting it in the test fails.
  - No HTTP request is made during a full walk (`HttpTestingController.verify()`).
  - The page's source uses no store, service, storage or `fetch` (test).
- **Motion budget.** Changing from one explanation to the next is at most three movements: the ring moves, the old explanation leaves as one group, and the new one enters as one group with its caption (test). That limit needed the caption to travel with its explanation, which is now so.

## Semantic fidelity

- **What happened.**
  - *Drawn:* the usual day, implied by "weekly"; the meeting being elsewhere now, reported; no reason given, reported, shown as an empty bubble beside the manager.
  - *Not drawn:* the open questions ("why", "when is it now") are left open, not drawn.
- **The one gap in the contract, as expected.** "The manager moved it" can't be stated without `shifts`, whose `later` is required. The manager is present only as the one who gave no reason.
  - In the pictures nothing says the manager did the moving. A person would likely assume it from the caption.
  - Whether that matters is your call. If it does, the fix is a contract change: `shifts` with the direction optional, or a direction-neutral `moves`. That needs your approval, and I haven't made it.
- **Readings, one by one:**
  - **slot:** faithful: "something else in the place it left".
  - **bad_coming:** what the reading says, minus "bad". "Bad" isn't drawn, on purpose, so the scene isn't darker than the others. What remains is "something unknown, outside, coming toward you". It is the weakest picture: a small empty dotted card.
  - **attention:** drawn as more room around the meeting where it is now. Their wanting it isn't drawn. The bigger outline could also read as "highlighted".
  - **pressure:** the most expressive. Someone higher up (open) and things coming down to the manager. It says nothing about the manager's mind.
  - **priority:** other things placed before the meeting. It reads as a queue.
  - **something else / own:** an open figure, with their words. The two look the same and differ only in their words. That is the honest limit (Q3): nothing more is known about either.
- **Steps.**
  - *Ask, check and wait* are drawn as the viewer's own intended step, in the "intended" dash, which differs from the "possible" dot.
  - *Leave* draws nothing. That is faithful (nothing is added), but the plan promised "a calm close of attention", and this doesn't show one. Open question 3.
- **Closing frame.** It is the scene with its equal marks, nothing more. It meets "quiet, nothing about the rating", but as a picture it isn't distinguishable from Step 4 before choosing. It doesn't yet *close* anything. Open question 4.

## The baseline (existing side-by-side stage, same meaning)

- **What happened.** The existing generator draws it as a phone with an empty speech bubble (screenshots 20–21). There's no week and no meeting: it has no rule for "the same thing in two places at two phases", so only the missing reason reaches the picture.
- **Readings.** These are drawn as stand-in cards with plain element names ("usual", "other", "demands", "above them"). On "pressure" the stacked cards' names overlap: three spacing warnings, which the page lists. "Something bad is coming" has one (a name 5.9 units from the ground line).
- **Left alone.** These are the existing generator's limits. I didn't change it in this stage; the test pins that its "what happened" side and frame are clean and lets its explanation drawings be imperfect.

For this situation, the in-place composer is clearly the more recognisable of the two. The baseline is weak here because of its generator, not because of the side-by-side layout as such.

## Accessibility

- **Keyboard only** (real key presses, in the browser):
  - Step 2: radio group by arrows, scale by arrows, then Next.
  - Step 3: Back, the five tick boxes, own text, Done, then Next, then the look buttons.
  - Step 4: options by arrows, then Next.
  - Step 5: the scale.
  - Each Next moves focus to the new step's heading. After Done, focus moves to the Next that replaces it.
  - The figure isn't a tab stop; it has no controls.
- **Text alternative** for every state, under the figure. **All draft wording, for your review.** In the baseline it describes the baseline's picture, not the in-place one (test).
- **Reduced motion:** a change is instant (see **How the evidence was taken**).
- **Light and dark:** both checked by eye (screenshots 17–18). Contrast ratios were not measured.

## Defects found and fixed during this review

1. **"Something else had to go in that slot" changed nothing visible** (screenshot 22). The possible item was drawn with the same dotted card as the empty day.
   - *Now:* the empty day is a bare outline, and the possible item sits inset in it, with a line written on it.
2. **The possible person in "pressure" was drawn solid, like the people who are there** (screenshot 23). That is an integrity failure (Q3).
   - *Now:* it is open, its ledge too, and a test guards it.
3. **The baseline showed the in-place text alternative.**
   - *Now:* each direction has its own, and a test guards it.
4. **Focus was lost when Done is replaced by Next.**
   - *Now:* focus goes to Next. **CS3 itself has the same loss** (`cs-not-enough.ts`, the Done button in `cs3_fit`). Not changed: that needs your approval.
5. **"Something bad is coming" floated, unconnected.**
   - *Now:* a dotted lead runs from it toward the viewer's side.
6. **Focus timing on step changes.**
   - *Now:* the heading is focused after the new step is drawn. In this frameless session, very fast key presses could still land before it; at human pace the order is right.

## Limitations and findings, unfixed

- **The surrounding region is large and empty** until an explanation is looked at. It reads more as a blue background than as "what isn't known".
- **Small, faint additions.** Several explanations are small next to the event: the slot item, "bad coming", "check" and "wait". On a 1440-px screen they read; scaled down, they fade.
- **Cross-fading captions.** The old and new captions cross-fade in the same place. That was seen in frozen frames only; live timing wasn't seen.
- **The approved figures face the same way,** so the manager faces away from the week (screenshot 19). Mirroring the second figure needs either an art variant (an artwork batch, your approval) or a flip in the composer.
- **Own reading and "Something I haven't thought of" look the same** (Q3: nothing more is known about either).

## Open questions for you

1. Does "the manager moved it" need to be in the picture (contract change), or is the caption enough?
2. Is the in-place direction the one to carry into Stage 1b?
3. Should "I'll leave it" show something (for example the viewer turning away, calm), or stay as nothing added?
4. Should the Step 5 frame differ from the Step 4 scene? If so, how should it close without reading as a result?
5. Which draft wording to keep: the text alternatives, "Look at a possibility", "Shows it around what happened. It doesn't tick or untick anything.", "· your first reading" and "The closing picture comes after the rating."?
6. Should CS3's own focus loss after Done (finding 4) be fixed in CS3?
