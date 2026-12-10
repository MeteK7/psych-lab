# CS3 "Not enough to go on": proposal to integrate the in-place scene (2026-12-03)

> **Status:** **accepted 2026-12-03 with every recommended answer** (questions 1–11; for question 11, my drafts go to the content review as they are). **Phase A done 2026-12-04** (`cs3-phase-a.md`). **R2 accepted 2026-12-07** (`visual-reviews.md` entry 7). **Phase B done 2026-12-07** (`cs3-phase-b.md`). **R3: "Accept with changes"** (`visual-reviews.md` entry 8), changes made 2026-12-08. Layout revised 2026-12-09 (picture beside the exercise from 1400 px, and at Step 1; no new R2); **R3 of the revision: "Accept for reviews"** (entry 9). **Your owner approval, for continuing development: 2026-12-10** (entry 10). Integration is complete; the psychology-trained reviewer and the content review remain before release to participants (`cs3-phase-b.md` §10). You approved the refined Stage 1b on 2026-12-03 (`cs3-stage-1b-refinement.md`); this is the integration proposal that approval asked for.

## What accepting this proposal authorizes

**Accepting authorizes Phase A only** (§4): preparing the scene in the Lab for integration. That means:
- the policy fixes in §3;
- the four remaining situations, if you choose that in question 1;
- the R2 Composition review material;
- then a stop for your R2 verdict.

**Phase B** (the integration into CS3 on the development code) starts only after your R2 verdict is "Accept". It is then authorized as described here, with any changes your verdict asks for.

**Not authorized, at any phase:**
- Commits, merges or pushes. Changes stay in the working tree for you.
- A change to the S12 contract (the manager's agency stays caption-only unless you decide otherwise in question 8).
- A change to the engine's public API (`shared/visual` exports) or its colour tokens.
- A picture for a situation the person typed themself (that waits for your Stage 3 privacy decision).
- The person's typed words in any picture.
- Any change to what CS3 records, beyond the `visual_source` provenance in question 6.
- The booth's "safe without supervision" rating.
- Paid requests, artwork generation, and protected material.

**Waits:**
- R3 (you, in the integrated exercise), the psychology-trained reviewer's review (with a veto), and the content review of the new words. All three happen in the test environment, before your merge.
- Stage 2 (the release scenario) and Stage 3 (typed situations).

## 1. What changes for the person doing CS3

CS3's steps, questions, tick boxes, ratings, records and wording stay as they are. What's added is one picture, in place, through Steps 2–5:

| CS3 step | The picture | What the person can do with it |
|---|---|---|
| 1 · Choosing a situation | None (as now) | — |
| 2 · First reading and certainty | What happened, the surrounding region closed. Nothing about any reading, before or after the rating. | Nothing: it's an illustration. |
| 3 · Could these explain it? | The same scene, with one equal mark per reading. | A new **"Look at a possibility"** group of buttons, one per reading, under the picture. Looking draws that reading around what happened. It never ticks or unticks anything, and it is never recorded (your Q1). The person's first reading is named in text only. |
| 4 · Finding out | The same scene, with the person's own chosen step at their side, drawn as intended, not as an outcome. "Leave" adds nothing. | Nothing new: CS3's own options drive it. |
| 5 · Looked at again | Nothing until the rating. After it, the quiet scene, with nothing about either rating. | Nothing. |

**Always true:**
- The picture is a **Tier 1 illustration** (`visual-system.md` §7). The step can always be completed without it: if it fails to load, is slow, or can't be shown, CS3 is exactly as today, and its text says everything the picture does.
- Reduced motion and the frame watchdog work as in the Lab (`cs3-stage-1b-refinement.md`, Motion).

## 2. Coverage: six situations, two scenes

CS3 offers six situations plus "your own". The Lab has scenes for two of them (`meeting_moved`, `no_reactions`).

| Situation | Scene | What it would likely need (not yet tried) |
|---|---|---|
| Your manager moves your weekly meeting… | Ready | — |
| In a group chat, your suggestion gets no reactions | Ready | — |
| A friend hasn't replied for a day | — | Probably existing mechanisms: something sent, the answer absent, time passing. |
| Your teacher writes "Come and see me after class" | — | A written note on your work: a thing with words on it, reported. Likely needs a new object (a page), but no contract change. |
| Your essay comes back with "Interesting, but is this the right question?" | — | **Possible contract gap.** The comment is a reported quote that is itself a question. S12 holds a `question` as unknown, which is the wrong commitment for a quote. This needs checking before it is promised. |
| A classmate walks past you without saying hello | — | **Possible contract gap.** "Walks past" is motion by someone, and the contract has no direction-neutral "passes by" (the same kind of gap as the manager's agency). |
| My own situation | None | Stage 3 (privacy). |

If CS3 shows pictures for some situations and not others, the exercise becomes uneven. Someone who picks the friend gets a different exercise from someone who picks the manager. That also makes CS3's records harder to compare. **Question 1** decides this.

## 3. What the scene must change before it can go into CS3 (found in the platform's policy)

Reading `visual-policy.md` and the visual contract against the Lab scene turned up three things the Lab didn't have to meet, but an exercise does:

1. **The person themself must be told apart by the area colour and a label** (`visual-policy.md` §3, exception of 2026-11-14, "people in a situation"). In the Lab scene, "You" is told apart only by its label and stands in the same grey as everyone else. The change is to draw the viewer in the Cognitive area colour, faceless and unexpressive as now. Nothing else changes colour (hope keeps its colour; nobody is greyed out).
2. **No clothing, hair, age or gender cues** (same rule). The approved figures' "b" and "c" variants are told apart by hair and clothing, so they can't be used in an exercise. **CS3 uses the drawn figures only.** That needs no new artwork.
3. **A visual request never carries typed text** (`shared/visual/visual.ts`). In the Lab, the person's own reading is drawn as an open figure **with their words as its caption**. In CS3 the open figure stays, but its words don't go into the picture. The page's own "Look at" button carries the person's words, as CS3's tick box already does. The picture's caption reads "Your own explanation". **Question 2** confirms this.

These are Lab changes, made and re-tested in Phase A, so R2 reviews what CS3 would really show.

## 4. Phases

### Phase A: in the Lab (authorized by accepting this proposal)
1. The three fixes in §3, in the Lab scene, with the Lab specs extended:
   - the viewer is drawn in the area colour;
   - no art variants are used;
   - no typed words appear in the picture in CS3 mode.
2. If you choose it in question 1, **Stage 1c**: scenes for the other four situations through the same reusable mechanisms, with no situation ids in shared code. Any contract gap is **reported with a proposed contract change for your approval, never made silently.** A situation that can't be drawn faithfully without one is reported, not forced.
3. **R2 Composition material** (`visual-policy.md` §9):
   - every state of every scene, in light, dark and forced colours, as approved baselines in `e2e/visual-lab.spec.ts` (as `cs2.cause-map@1` has);
   - measured contrast;
   - recorded motion;
   - an entry drafted in `visual-reviews.md` for your verdict.
4. **Stop** for your R2 verdict.

### Phase B: into CS3, on the development code (after your R2 "Accept")
1. **One copy of the scene code, outside the Lab.** The composer, the scene objects it uses and the situation meanings move out of `pages/lab/`, so CS3 never depends on Lab code. The Lab then imports them from there too, so there are no duplicates. Where they go is **question 5**.
2. **A Tier 1 visual source** for the scene: `cs3.situation@1`, resolved through the existing `VisualRequest` contract with closed facets only:
   - situation id;
   - step;
   - the reading looked at (an id from the content, or `own`);
   - the find-out choice.

   It loads on demand, in its own chunk, like the other figures.
3. **CS3** (`cs-not-enough.ts`):
   - the figure slot at full content width in Steps 2–5;
   - the "Look at a possibility" buttons in Step 3;
   - the Step 5 picture only after the rating;
   - the focus fix after "Done" (**question 9**).

   No step, rule or record changes otherwise.
4. **Content, `cs-not-enough` v5:**
   - the new words: the look control's legend and hint, "· your first reading", "Your own explanation", "What happened", the note "These are possibilities, not information.", the element names ("You", "Manager", "The group"), the "?" mark, and the text alternatives;
   - all drafts by me, for the content review;
   - the readings' own texts, used in the picture's captions, stay exactly as they are.
5. **Provenance:** each pictured step records `visual_source` (for example `scene:cs3.situation@1;theme:cognitive@1`), as CS1's room and MCII's path do (**question 6**). The API already accepts this key; no API change.
6. **Tests:**
   - CS3's unit specs: the picture never changes a tick; Step 5's picture waits for the rating; looking is never recorded; the picture's failure leaves the step as today.
   - `e2e/cognitive-shifts.spec.ts`: a keyboard-only path through the new buttons, an axe scan, and reduced motion.
   - The scene's integrity specs, carried over from the Lab.
   - The full suite.
7. **Docs:**
   - a dated entry in `cognitive-shifts-design.md`, replacing "not yet in the exercise" (line 55);
   - the R2 entry completed.
8. **Stop:** you check it in the test environment (R3). Then the psychology-trained reviewer (veto) and the content review run, before you merge.

**Not in Phase B:** the booth rating, typed situations, the release scenario (Stage 2), and the manager's agency (unless question 8 says otherwise).

## 5. Layout in CS3

CS3 is a single column, at most 60 rem (960 px) wide, so the picture gets about 912 px. Its words then render at about 12.3 px, slightly smaller than the Lab's 12.9 px at 1440, and still within the size measured as readable in the refinement.

**Recommended placement:** the picture comes first in each of Steps 2–5, above the step's question, with Step 3's look buttons directly under it. It sits in the same place in every step, so it reads as one scene that stays put.

**The cost:** on a 1024 × 768 or 1280 × 800 window, the picture takes about two thirds of the screen height. In Step 3, the tick boxes are below the fold, and the person scrolls between picture and boxes. That is the same trade-off as the Lab's stacked layout, measured there (**question 3**).

## 6. Risks, and how each is handled

| Risk | Handling |
|---|---|
| The picture reads as showing what others think | **Already in place:** the integrity specs (no minds drawn, readings equal, steps reveal nothing) carry over. **Still to come:** the psychology-trained reviewer has a veto. |
| Uneven experience across situations | Question 1. |
| Looking at readings is mistaken for answering | Looking is a separate group of buttons that never ticks or records, and its hint says so in words. R3 and the usability questions (`visual-policy.md` §9.5) check it. |
| Longer step pages, more scrolling | The layout in §5; measured in R3. |
| A slow machine drops to reduced motion by itself | Designed behaviour (frame watchdog). Every state reads the same without motion. |
| A meaning change breaks a scene silently | Every reading and step is validated against the S12 check in the specs (added in 1b), and the baselines catch visual changes. |

## 7. Open questions for you

1. **Coverage.** Should the four other situations get scenes in the Lab (Stage 1c) before CS3 shows any picture, or should CS3 show pictures for the two ready situations now and the rest later?
   **Recommended:** Stage 1c first, so every scenario of CS3 gives the same exercise. Any situation that hits a contract gap is reported to you, not forced.
2. **The person's own reading.** In CS3, should it appear as an open figure captioned "Your own explanation", with their words only on the page's button?
   **Recommended:** yes. The contract forbids typed text in a picture, and this keeps the person's words out of the visual pipeline.
3. **Placement.** Should the picture come first in each step, above the question, as in §5?
   **Recommended:** yes. Alternatives:
   - the picture after the question (the person reads the question first, but the picture moves down the page from step to step);
   - the picture only in Step 3 (shorter pages, but no longer one scene that stays put).
4. **Which steps.** Should the picture show in Steps 2–5, as in the Lab?
   **Recommended:** yes. It's what was reviewed.
5. **Where the scene code lives.** Should it live in an app-level folder outside both the Lab and the engine's public API (for example `web/src/app/scenes/`)?
   **Recommended:** yes. CS3 doesn't import Lab code, and the engine's API is unchanged. Moving it into the engine (in line with the independent-engine direction) would be a public API change and needs its own approval later.
6. **Provenance.** Should each pictured step record `visual_source`, as CS1 and MCII do?
   **Recommended:** yes. It is what `visual-system.md` §7 requires of Tier 1 visuals, and it records which picture was drawn, nothing the person did with it.
7. **Leave and the Step 5 picture.** Should both stay as reviewed ("Leave" adds nothing; Step 5 is the quiet scene) for this integration?
   **Recommended:** yes. A change to either is a design question that should go through the Lab first.
8. **The manager's agency.** Should it stay in the caption only, with no S12 change?
   **Recommended:** yes, for this integration.
9. **CS3's focus after "Done".** Fix it in Phase B, since that code is being changed anyway? Focus would move to the "Next" button that replaces "Done", as the Lab does.
   **Recommended:** yes. It is a small accessibility fix with no effect on content or records.
10. **The calendar's days** (refinement, open question 3). Should each day get an outline, so every day passes 3:1? That changes the calendar object, which other Lab scenes share.
    **Recommended:** yes in Phase A. Other Lab scenes keep it unchanged unless they ask for it.
11. **New wording.** All new words are my drafts. Do you want to set them yourself before the content review, or send my drafts to the content review as they are?
