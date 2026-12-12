# CS3 in place: Phase B report (integration approved for development)

> **Status, 2026-12-10:** layout revised (§8: the picture beside the exercise, and at Step 1; §8a: from the title down; §8b: side by side from 1600 px; §8c: **the picture 10% narrower, text and picture 46 : 54**). No new R2. **Your R3 of the revision: "Accept for reviews"** (`visual-reviews.md` entry 9). **Your owner approval, for continuing development: 2026-12-10** (entry 10). **Integration and release are now separate** (§10).
>
> **History:** Phase B was done on 2026-12-07, on the development code, as `cs3-integration-proposal.md` §4 describes it, authorized by your R2 "Accept" on `cs3.situation@1` (`visual-reviews.md` entry 7). **Your R3 verdict, 2026-12-07: "Accept with changes"** (entry 8). The changes were made on 2026-12-08 (§6). **Next: the psychology-trained reviewer (who has a veto) and the content review of the v5 words,** with `cs3-picture-review-form.md`, and then your merge.
>
> Nothing was changed in S12, the engine's public API (`shared/visual` exports), the colour tokens or protected material. There were no paid requests, no new artwork, and no Git operations by the assistant. Phase B and the first layout are on `test` and `main` since 2026-12-09; the 1600 px layout is in the working tree (§10).

**Your R2 "Accept" authorized, and this report covers:**
- recording the baselines;
- Phase B steps 1–7;
- this stop.

**It did not authorize, and nothing here does:**
- the content review's wording: every new word in v5 is my draft;
- the reviewer's decision;
- the booth rating, typed situations or the release scenario;
- any change to CS3's records beyond `visual_source`;
- a merge.

**Your R3 verdict would decide:** whether CS3 with the picture goes to the two reviews as it is, with changes, or back for revision. Your verdict on the five points in §5 is part of it.

## 1. Baselines recorded (step 1)

| Change | Where |
|---|---|
| Entry 7: your verdict "Accept" (2026-12-07). The 90 states × light, dark and forced colours, 270 images, are listed under "Baselines approved". The §7 findings of the Phase A report stay open, as you left them. | `docs/visual-reviews.md` |
| The 270 images copied, byte for byte, from `cs3-stage-1c/baselines/` | `web/e2e/visual-lab.spec.ts-snapshots/` (297 files) |
| `cs3.situation@1` in `ACCEPTED`, at width 960, with the 90 `cs3.<situation>.<state>` keys | `web/src/app/pages/lab/lab-baselines.ts` |
| The guard now expects 297 files, not 27 | `lab-baselines.spec.ts` |

The "approved baselines" browser test checks every image at zero tolerance. It passed before the code move and after it, so the move changed no pixel of the approved scene.

## 2. What changed (step 2)

| # | Change | Where |
|---|---|---|
| 1 | **The scene code has one copy, outside the Lab** (question 5): the composer, the scene objects, the vector-asset helpers, the shared meaning types and CS3's six situation meanings. The Lab imports them from there, so nothing is duplicated. A new spec checks that `scenes/` imports only the engine's entry point, the content, Angular and itself, with no Lab code and no exercise. The shared meaning file passes the engine's domain-word audit. | `web/src/app/scenes/` (`objects.ts`, `in-place.ts`, `meaning.ts`, `vector-*.ts`, `cs3/`), `scenes.spec.ts` |
| 2 | **The situation meanings take their words from CS3's content:** people's names, the "?" mark, "Your own explanation" and the text alternatives. They no longer depend on the Lab's P4 cases. The Lab's side-by-side baseline keeps its own four feature words, in the Lab. | `scenes/cs3/meanings.ts`, `pages/lab/cs3/cs3-flow.ts` |
| 3 | **CS3's visual source, `cs3.situation@1` (Tier 1),** through the existing `VisualRequest`. It takes closed facets only (§3). It loads on the first request, in its own chunk. | `scenes/cs3/facets.ts`, `situation.ts`, `source.ts`, `situation-visual.ts` |
| 4 | **Drawn figures only, always.** The Lab's prepared art is a shared registry the Lab fills. CS3's picture is composed with it emptied for that moment and restored afterwards, so CS3 draws the same whether or not the Lab was opened first. A spec checks this. | `scenes/objects.ts` (`drawnOnly`), `situation.ts` |
| 5 | **CS3 Steps 2–4: the picture first,** at the content's full width (about 928 px), above the step's question. | `experiences/cognitive-shifts/cs-not-enough.ts` |
| 6 | **Step 3: "Look at a possibility"** buttons directly under the picture: one per reading in CS3's order, the person's own after them, and "something else" last. The first reading is tagged "· your first reading". Pressing one shows that reading around what happened (`aria-pressed`). It never ticks or unticks anything and is never recorded. | `cs-not-enough.ts` |
| 7 | **Step 5: the picture appears only after the rating,** and below the comparison note. See §5, point 1: this departs from "picture first". | `cs-not-enough.ts` |
| 8 | **Focus after "Done"** (question 9): after the note appears, focus moves to Step 3's "Next". | `cs-not-enough.ts` (`showNote`) |
| 9 | **Content `cs-not-enough` v5:** v4 unchanged, plus a `scene` block with the look control's legend and hint, the first-reading tag, "Your own explanation", the element names ("You", "Manager", "The group", "Friend", "Classmate", "Teacher"), the "?" mark, and the text-alternative templates with one description per situation. The readings' own texts are unchanged and are used as the captions. Every new word is a draft for the content review. | `web/src/content/cs-not-enough.v5.json`, `content/index.ts` |
| 10 | **Provenance** (question 6): each pictured step (Steps 1–4 and the finish) records `visual_source`, for example `scene:cs3.situation@1;theme:cognitive@2`. The API already accepts this key. | `cs-not-enough.ts` (`provenance`) |
| 11 | **A situation the person typed themselves** gets no picture and no look buttons, as before. Typed situations are Stage 3. | `cs-not-enough.ts` (`pictured`) |
| 12 | **The Lab's CS3 page** now says the picture is in CS3, and that the page adds only the side-by-side baseline and the Lab's prepared art. Its 90 review states are built from the same facets CS3 sends, so the Lab shows exactly what CS3 asks for. | `pages/lab/cs3/lab-cs3-page.ts`, `cs3-states.ts` |
| 13 | **Docs:** a dated entry in `cognitive-shifts-design.md`, replacing "not yet in the exercise"; a change-log row in `visual-system.md`; the proposal's status line. In `cs3-phase-a.md`, the reduced-motion rows now say "at once, no in-between frames", as measured. | `docs/` |

## 3. What CS3 asks for: closed facets

CS3 asks for `{ scene: 'cs3.situation', facets }`. Every facet value is an id or a fixed word. None is text the person wrote.

| Step | Facets |
|---|---|
| 2 (first reading) | `situation`, `phase: event` |
| 3 (other readings) | `situation`, `phase: explore`, `own` (`none`, `first`, `added` or `both`), and `look` once a look button is pressed: a reading's content id, `own_first`, `own_added` or `unnamed` |
| 4 (find out) | `situation`, `phase: step`, `own`, and `find` once a way to find out is chosen (the content's id) |
| 5 (after) | nothing until the rating; then `situation`, `phase: close`, `own` |

The source draws nothing for what it doesn't know: an unknown situation, a phase it doesn't have, a look at a reading that isn't there, or a step that isn't the situation's. It never guesses one. Where the person wrote their own reading, the picture shows an open figure captioned "Your own explanation". Their words appear only on the page's own button, never in the request or the picture. A spec checks that no request contains the person's text.

## 4. Evidence

**Tests (run on this machine, 2026-12-07):**

| What | Result |
|---|---|
| Full unit suite (`npx ng test --watch=false`) | 107 files, 1940 tests passed, after the last change |
| CS3 unit specs: the picture is first in Steps 2–4; its text alternative; six look buttons with the first-reading tag; looking never ticks and is never recorded; an own reading's button; focus after "Done"; Step 5 has no picture before the rating and puts it after the comparison note; the content version is "5"; `visual_source` on each pictured step; the exact sequence of facets; no private text in any request; no picture for an own situation | passed |
| Scene specs: the import rule; the domain-word audit; each phase drawn as `cs3.situation@1`; nothing drawn for unknown input; drawn figures only, with the Lab's art left as it was; the source's id | passed |
| Browser: `cognitive-shifts.spec.ts`. The "Not enough to go on" test checks the picture's label in each step, a keyboard-only walk through the look buttons, that looking never ticks, focus on "Next" after "Done", the Step 5 picture only after the rating, an axe scan, and the Try-it `visual_source`. A new test runs dark mode with reduced motion and checks that the picture changes at once. | passed (run below) |
| Browser: the "approved baselines" (297 images, zero tolerance) and the CS3 parts of the parity suite | parity: passed; baselines: passed on rerun (run below) |
| `ng build` | OK. The scene and renderer are in their own lazy chunk (about 28 kB). CS3's own chunk (about 17 kB) doesn't contain it. No Lab art is in either. |

**Browser run after the last change:** `cognitive-shifts`, `visual-lab` and the CS3 parts of `visual-parity`, 95 tests in 17.9 minutes. 94 passed. One failed: in the forced-colours baselines, `cs3.situation-no_hello.step-check-forced` differed by 3 pixels, on the dashed outer frame's top edge. Nothing in the scene had changed since those images passed at zero tolerance. Run again on its own, twice each, all four baseline runs (light and dark, forced colours) passed. I read it as rendering under machine load, like the watchdog finding in Phase A, and add it to that finding. It is not a change in the picture. *If you want the test to tolerate a few edge pixels in forced colours, that is a separate decision; the tolerance is unchanged.*

**Screenshots:** `docs/cs3-phase-b/` holds 145 images and `shots.json`. They cover all six situations at 1440 × 900, 1280 × 800 and 1024 × 768 in light mode, and 1440 × 900 in dark mode. Each run shows Step 2, Step 3, Step 3 after a look, Step 4 after choosing "ask", and Step 5 before and after the rating. In every run there were no console errors, no horizontal scroll, and the picture was 928 px wide. (The script's "focus after Done" reading says "Done" because it reads before the focus move runs. The browser test checks the focus properly, and passes.)

Passing tests are not evidence of how the picture reads to a person. That is R3 and the reviewers.

## 5. Points for your R3 verdict (decided 2026-12-07; see §6)

1. **Step 5's picture comes after the rating and the comparison, not first.** With the picture first and its space held until the rating, the screen at 1280 × 800 showed a blank area and pushed the rating question below the fold. So the picture now appears under the comparison note once the person has rated. This departs from "the same place in every step" (proposal §5) in Step 5 only. *Your choice: keep it so, or put the picture first and accept the scroll.*
2. **The picture is drawn fresh in each step.** CS3 rebuilds each step's content when the step changes (an existing pattern on the session page), so the picture does not animate from one step to the next; it is simply there again, in the same place. Within Steps 3 and 4 it moves as before (reduced motion: at once). Making it carry across steps would mean changing the session page, outside this phase.
3. **If the person moves on before the picture has loaded,** that step's `visual_source` is `scene:cs3.situation`, without the version. The first load is one small chunk, so this should be rare. The record is never wrong; it is less specific.
4. **Two nested image roles.** The slot's `<figure role="img">` carries the text alternative, and the interactive figure inside has its own. axe passes, but a screen reader may announce the picture twice. That is how the existing slot and figure combine; changing it touches the engine's public parts, so it is not in this phase.
5. **At 1024 × 768 the picture takes about 540 of 768 px,** and the step's question starts below it. In Step 3 the person scrolls between the picture and the tick boxes. This is the cost named in proposal §5 (question 3).

The Phase A findings stay open: the event card's edge in forced colours, the weak drawing of readings that point at someone's mind, teacher and essay looking alike in Step 2, and the watchdog's sensitivity to machine load, which now also covers the one baseline image that differed by 3 pixels under load (§4).

## 6. Your R3 verdict, and the changes (2026-12-08)

Your verdict: **Accept with changes** (`visual-reviews.md` entry 8). Points 3, 4 and 5 were changed. Points 1 and 2 were set aside, as you decided.

| Point | What you decided | What changed | Where |
|---|---|---|---|
| 3. `visual_source` when the person moves on quickly | Make it specific, with no change to the architecture or to navigation | **CS3's picture now starts loading as soon as CS3 opens,** while Step 1 is answered, not on the first picture. By Step 2 the picture is drawn straight away (about 50 ms after "Next", measured), so its version is known before the person can move on. Nothing waits for it: navigation is unchanged. If the load fails, the next request tries again. If nothing has been drawn, the record still names only the scene, which is then true: nothing was shown. | `scenes/cs3/source.ts` |
| 4. The picture announced twice | Announce it once | **The slot's figure keeps the text alternative, and the drawn figure inside is hidden from assistive technology** by a small CS3 wrapper (`aria-hidden`). It holds nothing focusable. Edge's accessibility tree now shows one image, where it showed two. The engine and the slot are unchanged. | `scenes/cs3/situation-figure.ts`, `situation-visual.ts` |
| 5. The picture's height on short windows | Cap it, keeping its words at 12 px or more ("Cap at 12 px floor") | **On short windows the picture is a little narrower:** it fits the window less the space above it, but never below 887 px wide, where its smallest words are 12 px. On taller windows it stays at the column's full 928 px. It is centred in the column. | `cs-not-enough.ts` (styles) |
| 1. Step 5's picture after the rating | For the psychology-trained reviewer | Unchanged: after the rating, below the comparison. It is a question on the review sheet. | |
| 2. A picture that stays across steps | A separate improvement candidate | Unchanged. It would change the session page, which rebuilds each step; not part of this release. | |

**Measured in Edge, CS3's Step 2, after the changes:**

| Window | Picture (w × h) | Smallest words | Content below the picture starts at | Images in the accessibility tree |
|---|---|---|---|---|
| 1024 × 768 | 887 × 517 (was 928 × 541) | 12.01 px (was 12.57) | 752 px (was 776) | 1 (was 2) |
| 1280 × 800 | 928 × 541 | 12.57 px | 776 px | 1 |
| 1440 × 900 | 928 × 541 | 12.57 px | 776 px | 1 |

**What the cap does not do.** At 1024 × 768 the readable floor allows only 24 px less. So the step's question still starts below the picture, and in Step 3 the person still scrolls between the picture and the tick boxes. Showing Step 2's question without scrolling would need a picture about 440 px tall, with words of about 10 px. You chose readability.

**Loading, measured:** the picture's code loads at "Begin", while Step 1 is answered, and nothing loads at Step 2.

**Tests after the changes (2026-12-08):**

- **Full unit suite:** 107 files, 1941 tests passed, including the new checks: the picture is announced once (one labelled element, the slot's figure), and the picture's code starts loading before any request.
- **`ng build`:** OK. The CS3 wrapper is in the picture's lazy chunk, not in CS3's own.
- **Browser:** `cognitive-shifts`, `visual-lab` and the CS3 parts of `visual-parity`, 96 tests in 17.8 minutes. 94 passed, including two new CS3 checks:
  - one image in the accessibility tree;
  - a person who answers Step 2 and moves on without waiting still has `visual_source` with the version.

  Two failed, neither in what changed:
  - CS2's "Why did it happen?": a cause typed and added with Enter didn't appear. CS2 wasn't touched.
  - One approved CS3 image in dark mode, `no_reply.explore-own`, differed by 21 pixels. They were on the dashed outer frame's top edge, near its left end: the same place as the 3-pixel difference in §4. These images are drawn by the Lab, without CS3's page, and the composition is unchanged.

  Run again on their own, twice each, all 6 runs passed.
- **The frame's edge, a finding:** twice now, under the load of the long run, one image differed on the same few pixels of the dashed frame's top edge. It is rendering, not a change in the picture. I didn't loosen the zero tolerance. Two fixes are possible: start the dashed outline where its pixels are stable, or let the baselines test allow a few pixels on edges. Either is a separate decision, and the first would mean recapturing the baselines and a new R2.


The screenshots in `docs/cs3-phase-b/` were captured again after the changes (same coverage as §4).

## 7. What waits (as of 2026-12-08; now §10)

1. **The psychology-trained reviewer** (veto), with `cs3-picture-review-form.md` part A: the picture's readings, the look control, that looking is never recorded, and Step 5's picture placement (point 1).
2. **The content review,** with part B of the same sheet: the v5 `scene` words and the text alternatives (§2, row 9).
3. **Your merge,** once both accept. Nothing is committed.

**Kept for later, not part of this release:** a picture that stays in place across steps (point 2).

## 8. Layout revision (2026-12-09)

Your revisions after R3, both on CS3's page only. The picture itself (`cs3.situation@1`), its baselines, the engine and S12 are unchanged.

| What you asked | What changed | Where |
|---|---|---|
| The picture on the right, the exercise on the left, on desktop; responsive on smaller screens. From 1400 px (your answer), with the look buttons under the picture (your answer) | **From 1400 px wide:** the session page widens CS3's steps beyond the 60 rem column, centred, to `min(1460px, 100vw − 3rem)`, as the Lab's CS3 page does. CS3 lays them out in two columns. On the left is the exercise, at least 27.5 rem wide, so the 0–10 rating scale stays on one line (436 px measured). On the right is the picture, at up to 960 px, held in view (`sticky`) while the left side scrolls, with Step 3's look buttons under it. **Below 1400 px:** one column, exactly as before. | `flow/session-page.ts` (`wideSteps`), `cs-not-enough.ts` (`split`, `.layout`) |
| The picture at Step 1, as soon as a situation is selected, changing with the selection; what happened only | **Step 1** asks `{ situation, phase: 'event' }` for the selected situation: what happened, and the closed space around it, never a reading. Nothing is shown before a choice or for "My own situation". Side by side, it appears on the right. In one column, it appears under the list, so the list never moves. Step 1's record gains `visual_source`, as the other pictured steps have. | `cs-not-enough.ts` (`picture`, `submitSituation`) |

**For the keyboard and screen readers:**
- **Steps 2–4:** the picture still comes first.
- **Steps 1 and 5:** it comes after the step, since there it arrives only with an answer.
- **Step 5:** the picture still waits for the rating (your earlier decision, for the reviewer). Side by side, it appears on the right.

**Measured in Edge** (all six situations; `docs/cs3-layout/`, 294 screenshots and `shots.json`):

| Window | Layout | Picture (w × h) | Smallest words | Left column | Down at Step 3's "Done" |
|---|---|---|---|---|---|
| 1400 × 900 | side by side | 892 × 520 | 12.08 px | 440 px | picture in view |
| 1440 × 900 | side by side | 932 × 544 | 12.62 px | 440 px | picture in view |
| 1600 × 900 | side by side | 960 × 560 | 13 px | 480 px | picture in view |
| 1920 × 1080 | side by side | 960 × 560 | 13 px | 480 px | picture in view |
| 1280 × 800 | one column, as before | 928 × 541 | 12.57 px | — | picture scrolled away |
| 1024 × 768 | one column, as before | 887 × 517 | 12.01 px | — | picture scrolled away |

On every run there was no sideways scroll and no console error. In light and dark, the 0–10 scale is on one line.

**What this does not change:** below 1400 px, the person still scrolls between the picture and the controls. At Step 1 the picture is under the six situations, below the fold. This is the cost of keeping the 12 px floor; your answer chose it.

**Tests:**
- Unit:
  - no picture at Step 1 before a choice;
  - each selection asks for its event, and an own situation asks nothing;
  - Step 1 records `visual_source`;
  - the request sequence is re-pinned;
  - Try it may keep `visual_source` (as `result-sink.ts` allows).
- Browser, at 1440 × 900:
  - at Step 1, the picture is right of the list as soon as a situation is chosen by keyboard, and its label follows the arrow keys;
  - at Step 3, the picture is right of the tick boxes with the look buttons under it, and both are in view;
  - after scrolling to "Done", the picture is still in view;
  - no sideways scroll;
  - axe.
- Browser, at 1280 × 800: one column as before, with Step 1's picture under the list.
- Results (2026-12-09, after the revision):
  - full unit suite: 107 files, 1941 tests passed;
  - `ng build`: OK;
  - browser: `cognitive-shifts`, `visual-lab` and the CS3 parts of `visual-parity`, all 98 passed in 19.8 minutes, the approved baselines among them at zero tolerance, so the picture is unchanged.

### 8a. The picture at the top (2026-12-10)

**Your note, after R3:** in Step 3 and similar steps there was an empty band above the picture, which pushed the look buttons below the fold. You asked to move the picture to the top, so no one has to scroll for it.

**Cause:** side by side, the picture's column started below the page title and the step heading, about 134 px lower than it needed to.

**Change, from 1400 px only:** the session page lays CS3's steps out as one two-column grid:
- **left:** the title, the step heading, the exercise and "Stop";
- **right:** the picture, from the title down, still held in view while the left side scrolls, with Step 3's look buttons under it.

Its size and words don't change. Below 1400 px, nothing changes. The picture, its baselines, the order for the keyboard and screen readers, and the records are unchanged too. The steps of a situation the person describes (no picture) keep the 60 rem column.

**Code:**
- `flow/session-page.ts`: `.steps.wide` becomes the grid. It is applied only while a picture can show, through the new `CsStore.cs3Pictured`.
- `cs-not-enough.ts`: the component and its `.layout` join that grid (`display: contents`); the picture spans rows 1–4.

**Measured in Edge** (Step 1 with a situation chosen, Steps 2–4):

| Window | Picture's top, before → now | Picture (w × h) | Smallest words |
|---|---|---|---|
| 1400 × 900 | 217 → 83 px | 892 × 520 | 12.08 px |
| 1440 × 900 | 217 → 83 px | 932 × 544 | 12.62 px |
| 1608 × 890 (your screenshot) | about 265 → 80 px | 960 × 560 | 13 px |
| 1920 × 1080 | 217 → 83 px | 960 × 560 | 13 px |

At 1608 × 890, all of Step 3 fits on one screen without scrolling: the picture, every look button and "Done". The screenshots of the side-by-side layouts in `docs/cs3-layout/` were taken again after this change.

**Tests:**
- Browser, at 1440 × 900: the picture starts level with the title (within 24 px), and the look buttons are fully in view.
- Full unit suite: 107 files, 1941 tests passed.
- Browser: `cognitive-shifts` (14) and `visual-lab` (30, the approved baselines among them) passed.
- The R3 audit (§9), run again after this change: 30 runs, no problems.

### 8b. Proportions and the sideways scroll (2026-12-10)

**Your note:** a sideways scrollbar, and the picture too wide for the text beside it. You asked for a proper fix to the columns, not a tweak.

**Cause:**
- The wide layout reached past the page's 60 rem column. Its width was set from the window's full width (`100vw`), which includes the vertical scrollbar.
- I could not reproduce the scrollbar: 13 widths from 1380 to 2560 px, every step, a real scrollbar, and display scales of 100%, 125% and 150%. But a width taken from the whole window can be wider than the space the page actually has, and the app's browser pane is one place where that can happen.
- My earlier sideways-scroll checks compared the page with the window's full width too, so they could miss it.

The proportions were about 1 : 2, with text at 440–480 px and the picture at 892–960 px.

**Change:**
- **The page's own column widens, nothing is sized from the window.** While CS3's picture sits beside the exercise, the session page asks the app shell for its stage column (`shared/page-width.ts`, `PageWidth`; `app.css`, `main.stage`, 100 rem). The steps then fill that column in a grid, so nothing can reach past it.
- **2 : 3, from 1600 px** (your choice). The text is on the left and the picture on the right (`minmax(0, 2fr) minmax(0, 3fr)`, 2 rem apart). Below 1600 px, all of CS3 is in one column, as on narrow windows before. This keeps your 12 px floor: at 1600 px the picture is 913 px or more.
- **One breakpoint, one place:** `SIDE_BY_SIDE` in `shared/page-width.ts`, used by both the session page and CS3.

**Measured in Edge, Step 3, in a visible window with a real scrollbar:**

| Window | Layout | Text | Picture | Smallest words | Sideways scroll |
|---|---|---|---|---|---|
| 1440 × 900 | one column | 928 px (column) | 928 px | 12.57 px | none |
| 1599 × 900 | one column | 928 px (column) | 928 px | 12.57 px | none |
| 1600 × 900 | side by side | 608 px | 913 px | 12.36 px | none |
| 1608 × 890 | side by side | 612 px | 917 px | 12.42 px | none |
| 1920 × 1080 | side by side | 614 px | 922 px | 12.48 px | none |
| 2560 × 1440 | side by side | 614 px | 922 px | 12.48 px | none |

- From 1600 × 900, all of Step 3 is in view at once: the picture, its look buttons, the tick boxes and "Done".
- At 1600 × 900, the text sits 16 px from the window's edges, the column's usual padding. From 1632 px, the column is centred.

**Known limit:** the picture with Step 3's look buttons is about 800 px tall. On a window shorter than that, it can't stay in view while the left side scrolls, so part of it scrolls away.

**Screenshots:** `docs/cs3-layout/` now holds all six situations at 1600 and 1920 (side by side), 1440, 1280 and 1024 (one column), and 1600 dark, from 2026-12-10. The 1400 and dark 1440 sets (84 images) showed the old layout and were removed; Git has 42 of them, and the other 42 had never been committed. 36 runs, no sideways scroll, no console error.

**Tests:**
- Browser, at 1600 × 900:
  - text and picture split about 2 : 3;
  - the picture ends inside the window, with no sideways scroll;
  - all of Step 3 is in view without scrolling.
- Browser, at 1440 × 900: one column, and the page keeps its usual 60 rem width.
- Every sideways-scroll check now compares the page with the visible width (`clientWidth`), not the window's full width.
- Results:
  - full unit suite: 107 files, 1941 tests passed;
  - browser: `cognitive-shifts` 14 passed;
  - `visual-lab` 30 passed. The approved baselines failed once on `no_reactions` Step 3, the known edge flake under load (§10), and passed when run again. The Lab doesn't use the session page.

### 8c. The picture 10% narrower (2026-12-10)

**Your note:** the picture could be 10% narrower.

**Change, side by side only (from 1600 px):** the columns go from 40 : 60 (§8b) to **46 : 54**. The picture's column is 10% narrower, and the text gets the space. The outer edges don't move. One column, below 1600 px, is unchanged.

| Window | Text | Picture, §8b → now | Smallest words, §8b → now |
|---|---|---|---|
| 1600 × 900 | 700 px | 913 → 821 px | 12.36 → 11.1 px |
| 1608 × 890 | 703 px | 917 → 826 px | 12.42 → 11.2 px |
| 1920 × 1080 | 707 px | 922 → 829 px | 12.48 → 11.2 px |

**The cost:** side by side, the picture's smallest words are now about 11 px, below the 12 px floor you chose on 2026-12-08. The words are part of the picture, so they shrink with it. Larger words would mean a new composition version and an R2.

**Tests:** with §8d.

### 8d. Less space above the title (2026-12-10)

**Your note:** reduce the margin on top of the exercise's title.

**Change:** 24 px between the top bar and the title, instead of 45 px. The title's own top margin is gone, and only the page's padding is left (`flow/session-page.ts`). It applies to every exercise and window size, so titles stay consistent. Side by side, the title now starts level with the picture's column. The gap between the title and the step counter is unchanged.

**Tests (§8c and §8d together):**
- full unit suite: 107 files, 1941 tests passed; `ng build`: OK;
- browser: `cognitive-shifts` 14, `keyboard`, `mcii` and `pages` 22, all passed. New checks: the 46 : 54 split, and the title at most 28 px under the top bar;
- `visual-lab`: 29 of 30 passed. The approved baselines failed on one image (`no_reply.step-wait-dark`) and passed twice when run alone: the same test that has failed under load before, on other images (§10);
- the R3 audit (§9): 30 runs, no problems;
- the screenshots in `docs/cs3-layout/`, all taken again: 36 runs, no sideways scroll, no console error.

## 9. Your R3 of the revision (prepared 2026-12-09)

**Decided:** no new R2 (yours, 2026-12-09). The picture is unchanged, and Step 1 shows the `event` state accepted in entry 7.

**Where to look:**
- The preview, CS3 "Not enough to go on" → Try it.
- Or `npm start` in `platform/web`, then http://localhost:4310/areas/cognitive-shifts.

Please check both layouts: a window of 1600 px or wider (side by side), and a narrower one (one column). *(Updated 2026-12-10, §8b.)*

**What to check:**
1. **Step 1:** select each of the six situations in turn. Its picture appears on the right at once and changes with the selection. It shows what happened only. "My own situation" shows none.
2. **Steps 2–4:**
   - the picture on the right, in view as you scroll the left side;
   - Step 3's look buttons under it;
   - the tick boxes, the text field and "Done" on the left.
3. **Step 5:** no picture until you rate; then on the right. This placement is the reviewer's decision.
4. **Below 1600 px:** one column, with Step 1's picture under the list.
5. **The six situations side by side:** screenshots in `docs/cs3-layout/`. File names are `<width>x<height>-<situation>-<step>.png`, with `dark-` for dark mode.

**Checked automatically** (run again 2026-12-10, after §8b): 30 runs, each through Steps 1–5. The runs covered all six situations in five settings:
- 1600 light, side by side;
- 1440 light, one column;
- 1920 dark with reduced motion, side by side;
- 1600 forced colours, side by side;
- 200% browser zoom of a 1600 window (800 CSS px, one column).

Each run checked:
- axe (WCAG 2.2 AA, serious and critical) at every step: **0 problems**;
- no sideways scroll: **0**;
- the picture announced once at every step: **all**;
- for the keyboard, Step 3's look buttons come before the tick boxes: **all**;
- looking never ticks anything: **all**;
- after "Done", focus is on "Next": **all**;
- no picture in Step 5 before the rating: **all**;
- the picture doesn't move under reduced motion: **all**;
- the Try it record keeps only `during`, `task` and `visual_source`, with the versioned `visual_source` on all five steps, and no ratings: **all**;
- nothing typed (an own explanation marked PRIVATE) is in any request or record: **all**;
- console errors: **0**.

The audit's results are in `docs/cs3-layout/r3-audit.json`. These are automated checks: a screen reader was not used by a person, and how the picture reads is your judgement.

**Still open, not changed here:**
- in forced colours, the event card's edge (Phase A);
- readings about a mind are drawn lightly, by design;
- teacher and essay look alike, which is now visible at Step 1 too (review sheet, part A question 9);
- the unstable baselines test (§10).

## 10. Code integration and participant release

### Code integration
Checked on 2026-12-10, after a fetch:
- **Already on `test` and `main`** (pull requests 16 and 17, 2026-12-09): Phase B and the first, 1400 px layout. All three branches hold the same files, so nothing committed is waiting.
- **Not committed:** the 1600 px layout, 46 : 54, the smaller margin above the title, and these documents. One effect reaches beyond CS3: that margin, on every exercise's page.
- **To integrate it:** commit, push, then a pull request into `test`, and one into `main`. Your approval covers development; each Git step is yours.

### Participant release
Merging shows CS3 to no one. It is closed in production three times: the area (`areas.ts`), the exercise (`registry.ts`) and the API (`schemas.py`). Before opening it:
1. **The psychology-trained reviewer** (veto), with `cs3-picture-review-form.md`. Not started.
2. **The content review:** three reviewers other than you, one of them psychology-trained (`cognitive-shifts-review-plan.md` §2). Not started; your approval is recorded but doesn't count as one.
3. **Hallion & Ruscio 2011 read in full,** or its line removed from CS3's explanation. CS3's other two sources are read.
4. **The release change,** with `check.ps1` green and the release logged.

**Careful with step 4:** `cognitive-shifts-review-plan.md` §7 says to empty `DEVELOPMENT_ONLY_EXERCISES`. Since it was written, MCII and the camera angle were added to that list, and they have gates of their own. Remove only the ids being released.

The booth's "safe without supervision" rating is a separate decision.

**`check.ps1`, 2026-12-10: not green.** Everything passes except:
- **Two formatting checks** on one line of `api/tests/test_sessions.py`, there since 2026-11-16. Unrelated to CS3.
- **The approved-baselines browser test, which is unstable.** It failed in 3 of 5 runs, also when run alone, each time on a different image and by about 15 pixels. Load isn't the cause, as first thought. The layout revision changed none of the picture's drawing code.
