# CS3 in place: Phase A report (for your R2 verdict)

> **Status:** Phase A done 2026-12-04, as accepted in `cs3-integration-proposal.md` (every recommended answer), with the figure fixes you chose ("Fix figures first") before R2. **Stopped for your R2 verdict.** Nothing in CS3, its content, S12, the engine's public API or protected material was changed. Two engine internals were fixed where the parity suite found canvas drawing differently from SVG (§1, rows 10–11). There were no paid requests, no new artwork and no Git operations.

**Your R2 "Accept" would authorize:**
- recording the verdict in `visual-reviews.md` entry 7 (drafted, verdict open);
- copying the 270 candidate images from `cs3-stage-1c/baselines/` into `web/e2e/visual-lab.spec.ts-snapshots/`;
- adding `cs3.situation@1` to `web/src/app/pages/lab/lab-baselines.ts` (`ACCEPTED`), so the "approved baselines" browser test checks them;
- Phase B as the proposal describes it.

**It would not authorize:** the content review's wording (every word below stays a draft for it), the psychology-trained reviewer's review (veto), a contract change, new artwork, or a merge.

**Waits:** R3 (you, in the test environment) and the two reviews, after Phase B.

## 1. What changed in the Lab

| # | Change | Where |
|---|---|---|
| 1 | **The viewer is drawn in the Cognitive area colour** with the label "You"; everyone else stays neutral grey. Nobody is greyed out, and nothing else changes colour (`visual-policy.md` §3, people in a situation). | `objects.ts` (`person(..., own)`), `in-place.ts` |
| 2 | **No art variants** (hair or clothing cues): CS3 scenes use the drawn figures. A group of people is drawn as repeats of one figure. | `in-place.ts` |
| 3 | **No typed text in the picture.** A reading the person wrote is an open figure captioned "Your own explanation". Their words are on the page's own "Look at" button. | `cs3-flow.ts` (`OWN_CAPTION`), `lab-cs3-page.ts` (`lookName`) |
| 4 | **Calendar days outlined** (your answer to question 10): each day has its own outline in the people's line colour, on a lighter page. The head band is now in the page's tint, so the calendar's outline and the moved meeting's lead keep 3:1 where they cross it (measured; they were 2.68:1 over the darker band). | `objects.ts` (`calendar(..., edged)`) |
| 5 | **Stage 1c: the other four situations** (`teacher_note`, `no_reply`, `essay_comment`, `no_hello`), in CS3's order, through the same mechanisms. No situation ids were added to shared code, and the domain-word audit passes. | `cs3-meanings.ts`, `in-place.ts` |
| 6 | **Found in the captures, and fixed:** a message between two people was drawn over the page when a page stands between them (the teacher's "in person" reading, and the Step 4 "ask" bubble). It now goes beside the sender, outside, pointing in. | `in-place.ts` (`sends`) |
| 7 | **One name for review:** every state of every situation can be drawn as one composition, `cs3.situation@1`, in the Lab's parity harness. This is the name Phase B's visual source would use. The Lab page itself is unchanged. | `cs3-states.ts`, `lab-parity-cases.ts`, `in-place.ts` (`composeInPlace(..., as)`) |
| 8 | The Lab page's lead now says "Stages 1a–1c … for each of CS3's six situations". | `lab-cs3-page.ts` |
| 9 | **The drawn figures, reshaped for the parity suite** (your choice, 2026-12-04). Each limb's rounded ends turned inwards (a bite at every hand and foot, and "wings" at the shoulders, with hair-thin spikes). They now turn outwards. Arms overlap the body along their inner side, legs stand a clear gap apart, and the walking figure's hips are wider and its arm swing smaller. Every figure is one shape, all parts turning the same way, filled twice over: the camera-angle room's technique, so overlapping parts leave no seam. Open figures are drawn once, as outlines. | `objects.ts` (`person`, `capsule`) |
| 10 | **Engine, canvas backend:** a circle or ellipse now starts on the left and runs anticlockwise, as its SVG path data does, so a dashed circle's dashes fall where SVG's do (the dashed clock was the first dashed circle in the parity suite). Solid circles are unchanged. | `rendering/canvas/canvas-backend.ts` |
| 11 | **Engine, gradients on paths:** a path's gradient now spans its tight box, the one SVG fills across. The layout box counts each arc's radius and each curve's control points, which shifted the gradient on canvas (the message bubble was the first gradient-filled path in the parity suite). Layout and validation keep the conservative box. SVG drawing and the approved baselines are unchanged; canvas and exported PNGs move closer to SVG. | `generation/curves.ts` (`tightPathBounds`), `integration/pipeline.ts` |
| 12 | **A card's second text line** is 75% of the first, not 60%. On the small meeting card it was under the parity suite's 24-unit "small mark" size, and a line in the ground's own tone can't show when it's drawn alone, which that check requires. | `objects.ts` (`card`) |
| 13 | **The parity suite's heavy tests run in parts:** everything else, then CS3 one situation at a time, so no test passes its 10-minute limit. The criteria are unchanged. | `e2e/visual-parity.spec.ts` |

## 2. The four new situations

How each reading is drawn. Every reading is drawn only from its own statements, around what happened, dashed, as one possibility.

**"Your teacher writes 'Come and see me after class' on your assignment."** What happened: you, the teacher, and between you the assignment with the note on it.

| Reading | Drawn as |
|---|---|
| They'd rather explain feedback in person | something said, from the teacher, beside them |
| Bad news about my grade | a ring around the assignment (something about the work as a whole) |
| Several students asked | open figures beyond the teacher, each with a note |
| Something to fix / They liked something | a ring around one line of the work, **alike** (see §3) |
| Something I haven't thought of | an open figure |

**"A friend hasn't replied to your message for a day."** What happened: your message in the conversation, and the place of a reply, empty.

| Reading | Drawn as |
|---|---|
| They've got a lot going on | other things of theirs, before it |
| They don't want to talk to me | something held back on their side (not wanting isn't drawn) |
| They want to reply properly | a later time, on their side |
| Something I said bothered them | a ring around your message (being bothered isn't drawn) |
| Saw it at a bad moment and forgot | later messages pushing it out of view |
| Something I haven't thought of | an open figure |

**"Your essay comes back with: 'Interesting, but is this the right question?'"** What happened: as for the teacher's note, with the comment on the essay.

| Reading | Drawn as |
|---|---|
| A lot to mark | a pile of other work waiting for the teacher |
| The whole essay misses the point | a ring around the whole essay |
| Interesting enough to challenge | something said, from the teacher |
| How this teacher pushes everyone | open figures beyond the teacher, each with a comment |
| My question needs sharpening | a ring around the essay's question |
| Something I haven't thought of | an open figure |

**"A classmate walks past you without saying hello."** What happened: you, the classmate walking on along a track, and beside them the place of a hello, empty.

| Reading | Drawn as |
|---|---|
| They didn't see me / Caught up in their own thoughts | a line between you: apart, **alike** (see §3) |
| They don't like me | something held back on their side (not liking isn't drawn) |
| A bit annoyed with me | something they hold (being annoyed isn't drawn) |
| Felt awkward, unsure whether to say hi | a moment, waiting, on their side |
| Something I haven't thought of | an open figure |

Step 4 (ask, check, wait, leave) is drawn at your side in every situation, and reveals nothing. Step 5 is the quiet scene, after the rating.

## 3. What the scenes can't tell apart, or don't draw

- **Alike, by design** (your Q3 rule: never invent to make a difference). The specs check these pairs are drawn identically, and that every other pair differs. The caption carries the difference.
  - "Something I need to fix" and "They liked something": both are about one part of the work, and the text says nothing more.
  - "They didn't see me" and "Caught up in their own thoughts": both mean you were apart. Seeing and thinking aren't drawn.
- **Minds aren't drawn.** "Don't want to", "don't like me", "annoyed" and "bothered" are shown only by what would be around the event: something held back, something held, or something about the message. They are honest, and weak; the caption does the work.
- **"For a day"** (no reply) is in the words, not the picture.
- **"Bad news about my grade"** draws a ring around the whole assignment, because the grade isn't in the text. "The grade" is a draft word used only by the side-by-side baseline.
- **The ask bubble** sits beside you, outside the event, when a page stands between you and the other person. Elsewhere it is next to you, inside.

## 4. Contract

**No contract gaps.** All four situations are written with S12 predicates that already exist (`sends`, `located-in`, `part-of`, `form`, `passes` with a mover, `apart`, `exchange-absent`, `reacts`, `waiting`, `holds`, `displaced`, `precedes`, `question`, `alternatives`). Each representation, and each reading and step joined to it, passes the S12 check. The essay's quoted question is treated as a reported comment, not as an S12 `question`.

## 5. Draft words (for the content review)

None of these is reviewed wording. The readings' own texts are CS3's own, unchanged.

| Key | Draft |
|---|---|
| Own reading's caption | Your own explanation |
| `el.friend`, `el.classmate`, `el.teacher` | Friend, Classmate, Teacher |
| `mark.unclear` | ? |
| `ft.bothered`, `ft.grade`, `ft.whole` (side-by-side baseline only) | bothered them, the grade, all of it |
| `alt.event`, per situation | the four sentences in `cs3-meanings.ts` (e.g. "Between you and your friend, your message sits in the conversation, and the place where a reply would be is empty.") |
| State text alternatives | `altText` in `cs3-flow.ts`, unchanged from 1b |

## 6. Evidence

All in `docs/cs3-stage-1c/`:
- **Screenshots** of every state of all six situations at 1440 px (`1440-<situation>-NN-*.png`), plus Steps 2–3 at 1280 and 1024. Dark mode, every reading: `dark-<situation>-<reading>.png`.
- **Baseline candidates:** `baselines/`, 90 states × light, dark and forced colours = 270 images, 960 px wide, drawn by the parity harness the way the approved baselines are.
- **Measurements:** `measurements-shots-contrast.json` (sizes; every element's contrast, every reading and Step 4 choice, light and dark; axe), `measurements-motion.json` (frame by frame, full and reduced).

### Contrast (1440 px, every reading and Step 4 choice, six situations)

| What | Light | Dark | Needed |
|---|---|---|---|
| Words in the scene (names, captions, the note, the "?") | ≥ 7.22:1 | ≥ 7.74:1 | 4.5:1 |
| Dotted "possible" lines (readings, open figures, held-back speech, clocks, steps) | ≥ 3.14:1 | ≥ 5.04:1 | 3:1 |
| Lines that carry what happened (people, messages, pages, calendar edge and days, empty slot, track, marks) | ≥ 3.14:1 | ≥ 5.04:1 | 3:1 |
| The page's own controls and text (axe) | no violations | no violations | — |

**Still under 3:1, as in 1b:** the faint inner edges of tonal surfaces (the region's, the event card's, the conversation's, the page's), each under an outline or edge that passes, and the placeholder lines inside messages and notes, which are texture meaning "text". **Forced colours** weren't measured; they are in the baseline candidates (and see §7).

### Motion (1440 px; one change of each kind per situation)

| Change | Full motion | Reduced motion |
|---|---|---|
| None → a reading | settles in 320–600 ms | at once, no in-between frames |
| One reading → another | settles in about 400 ms, the old caption gone at once | at once, no in-between frames |
| Step 4: none → ask | settles in 330–470 ms | at once, no in-between frames |
| Step 4: ask → leave | one frame (it only takes away) | at once, no in-between frames |
| Step 5: the rating given | the scene appears in one frame | at once, no in-between frames |

With reduced motion, all 30 recorded changes (5 kinds × 6 situations) had **0 in-between frames**. Each was complete at most 126 ms after the click, counted from the click and including the page's own update, not any animation (`measurements-motion.json`, `reduced`).

### Tests
- The full web unit suite: 105 files, 1929 tests, all passing (1747 before Phase A). New: `curves.spec.ts` (the tight box).
- Per situation (in-place spec): every state is valid with no spacing warnings; changes stay within the motion budget; what happened is identical in every state; nothing about an explanation shows before exploring; each reading cites only its own statements; the alike pairs are identical and every other pair differs; Step 4 reveals nothing; added figures are open; the close is quiet; the domain-word audit passes.
- `cs3-states.spec.ts`: 90 states, all drawn as `cs3.situation@1`, valid, each with a text alternative; the viewer's own words never in the picture; all in the parity harness.
- **The browser suites** `e2e/visual-parity.spec.ts` and `e2e/visual-lab.spec.ts`: **101 tests, all passing** (35 minutes). The SVG–canvas parity suite now covers all 90 CS3 states at ×1, ×1.5 and ×2, light and dark, plus their exports. The approved-baselines test passes; the CS3 candidates aren't in it until your "Accept".

## 7. Findings for your verdict

1. **Forced colours: the "What happened" card has no edge.** The engine maps a tonal surface to the system background in forced colours, so the card's outline drops and only its label marks it. The region around it keeps its dashed edge. This is the shared engine's mapping, not the scene's, so I haven't changed it (it would touch the engine). If it matters for CS3, it's a separate engine change for your approval.
2. **The readings that point at a mind are weak** (§3). They are faithful, but their pictures are small; the captions carry them.
3. **The teacher's note and the essay look alike in Step 2** (a page between you and the teacher, something written on it). That's by design: both say the same kind of thing, and the mechanisms are reused, not drawn per situation. The caption below tells them apart.
4. **Fixed, at your choice: the parity suite on the CS3 states.** Putting the 90 states in the parity harness (how baselines are captured) put them in the SVG–canvas parity suite too, which failed. The causes were the figures' limb ends and seams, the canvas backend's circle start, a path gradient's box, and a ground-toned line too short to count. All are fixed (§1, rows 9–13), and the whole suite passes. **The figures look slightly different from what you saw in 1a and 1b**: round hands and feet, arms close to the body, a narrower arm swing when walking. The baseline candidates are captured with the new figures.
5. **Not from Phase A, and not reproduced:** the Visual Lab browser test "the watchdog moves a slow figure to the reduced tier" failed twice while other heavy runs were going, then passed in the full run. It is timing-sensitive under load.
