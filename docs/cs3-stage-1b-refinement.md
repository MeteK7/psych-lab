# CS3 in one scene: Stage 1b refinement (2026-12-03)

**Covers:** a bounded refinement of Stage 1b, from your review. It is not a redesign. It makes the unclear marker visible and separates the group's figures. It makes the scene readable and measures its contrast at realistic desktop sizes, and it records real transitions, with and without reduced motion. Both situations are covered.
**Where:** the Lab page `/lab/cs3` (development build only). It records nothing.
**Status:** **stopped for your review.** After your approval, the next step is a written proposal for CS3 integration, not an implementation.

## How the evidence was taken (and why it's better than in 1b)

- **The real page, in a real browser, at real sizes.** I used headless Microsoft Edge, driven by the project's own Playwright, against the local development server and its test API. The same Lab page you use was captured at **1440 × 900**, **1280 × 800** and **1024 × 768**. Nothing is scaled down and no layout is injected: what you see is what a person at that window size sees.
- **Animation frames run headless.** At about 56 frames a second, so transitions could be measured as they play. The Claude window couldn't do this in 1a or 1b.
- **Measured, not judged by eye.**
  - Contrast was computed per element and per state, from the colours the browser actually resolved. Each element is measured against what lies under it, translucent layers included.
  - Motion was recorded every frame for 1.6 s after each change: what moved, when it started, when it settled.
  - The page itself was scanned with axe.
- **Where it is:**
  - Screenshots: [`cs3-stage-1b-refined/`](cs3-stage-1b-refined/).
  - Raw numbers: `measurements-shots-contrast-motion.json` (sizes and contrast) and `measurements-motion.json` (the clean motion run; see **Motion**).
  - The capture script is a one-off in my scratch folder, not in the project. I can add it to `e2e/` if you want it kept.

## What changed

| # | Finding (from your review) | Change | File |
|---|---|---|---|
| 1 | **Unclear marker too small** | The whole message is now ringed (dotted), and the "?" sits in a larger ring beside it, in the full-strength label tone. The ring is around the message itself, because the reading is about your message, not about anyone. | `in-place.ts` (`form`) |
| 2 | **Group figures touching** | The figures are spaced 50 units apart instead of 40, with clear gaps between shoulders. The "some, not all" ring still fits around two of them. | `in-place.ts` (`standTogether`) |
| 3 | **Responsive readability** | Measured first: at 1024 px the two-column layout squeezed the scene to **506 px**, so its words were **~7 px**; at 1280 px they were ~10 px. Now the page keeps the two columns only where the scene gets its full width (windows of 1400 px and up). Below that, the picture sits under the steps at full width. Names now render at **12.4 px or more at every width from 1024 to 1920 px** (12.9 px at 1024 and 1440, 13.8 px at 1600 and up), with no horizontal scroll. | `lab-cs3-page.ts` (styles only) |
| 4 | **Measured contrast** | Measured first: in light mode, every dotted "possible" line drawn in the region around the event was **2.76:1**, under the 3:1 that lines carrying meaning need. So were the conversation's edge (1.75:1), the calendar's edge (2.4:1) and the meeting's empty slot (2.68:1). Fixes: <ul><li>the region takes the lightest tint that still sets it apart, with its own dotted edge;</li><li>the conversation and the calendar get an outline in the people's line colour;</li><li>the empty slot now sits inside its day, on white.</li></ul> | `in-place.ts` |
| 5 | **Transitions, as they play** | Recorded (see **Motion**). This found one real defect: mid-change, the old and new captions overlapped and neither could be read for about a third of a second. Now the old caption goes at once, and the new one fades in with its drawing. | `in-place.ts` (caption) |

**Unchanged:**
- CS3, its content JSON, P4, the S12 contract, the engine's public API and its colour tokens;
- the readings' meanings and every integrity rule;
- Step 4 and Step 5 motion: nothing was added (see **Motion**).

There was no paid request, no artwork generation and no git operation.

## Contrast, measured (1440 px, every reading and Step 4 choice, both situations)

| What | Light | Dark | Needed |
|---|---|---|---|
| Words in the scene (names, captions, note, the "?") | ≥ 7.22:1 | ≥ 7.74:1 | 4.5:1 |
| Dotted "possible" lines: readings, open figures, held-back speech, the clock | ≥ 3.14:1 (was 2.76) | ≥ 5.04:1 | 3:1 |
| Lines that carry what happened: people, message, conversation edge, calendar edge, empty slot, marks | ≥ 3.14:1 | ≥ 5.04:1 | 3:1 |
| The page's own controls and text (axe scan) | no violations | no violations | — |

**Still under 3:1, and why I left them:**
- **Faint inner edges under a stronger outline** (the region's, the conversation's and the calendar's own tonal edges): the outline drawn over each one passes, and it is what the eye uses.
- **The calendar's header band and the tint of its day cells** (light 1.17–1.36:1, dark 1.39–1.98:1). The days are told apart by these faint tints. The one day that matters, the empty usual slot, has its own outline that passes. Making every day outlined would change the calendar object, which other Lab scenes share. **Open question 3.**
- **The placeholder lines inside the message and the meeting card.** These are texture meaning "text", not information.

**Not measured:** forced-colours (high-contrast) mode.

## Motion, measured (1440 px)

| Change | Full motion | Reduced motion |
|---|---|---|
| Looking at an explanation (none → one) | a fade of ~320–370 ms: new drawing in (and old out) | complete in one frame, 0 frames in between |
| One explanation → another | ~370 ms | one frame |
| Step 4, choosing "ask" | the step fades in, ~310 ms (same in both situations) | one frame |
| Step 4, changing to "leave" | instant (the step goes at once) | one frame |
| Step 5, after the rating | the closing picture appears at once, no animation | one frame |

- **Unnecessary motion in Step 4 or 5:** nothing was added. Step 4 keeps its existing short fade-in; Step 5 has none.
- **Captions** never overlap now (filmstrip `motion-no_reactions-buried-to-bad_idea-0…5.png`, frames ~110 ms apart; frame 1 is mid-change).
- **The first run was distorted by my own screenshots.** Taking screenshots during a transition dropped frames, and the figure's frame watchdog then switched itself to reduced motion for the rest of that page. That made one change look instant. `measurements-motion.json` is a clean rerun without screenshots during motion.
  - This is the engine working as designed, but worth knowing. On a slow machine, CS3 would drop to reduced motion by itself.

## The states, and what a person should understand

The sentences per state are those of the Stage 1b review, and still hold. What's new in the pictures:

| Screenshot (in `cs3-stage-1b-refined/`) | What to look at |
|---|---|
| `1440-no_reactions-06-step3-unclear.png` | The message ringed, the "?" beside it: readable at a glance. |
| `1440-no_reactions-07-step3-agree.png`, `1024-…-04-step3-agree.png` | Three separate people, two of them ringed. |
| `1440-no_reactions-01-step2.png` | The conversation now has a clear edge, and the region around is lighter. |
| `1440-meeting_moved-03-step3-slot.png` | The calendar has a clear edge, and the empty slot sits inside its day. |
| `1024-*-00-page.png`, `1280-*-00-page.png` | At these widths the steps come first and the picture follows below, at full size. |
| `1440-*-00-page.png` | At 1440 px and up: steps on the left, picture on the right, at full size. |
| `dark-*.png` | Every reading in the dark scheme. |
| `1440-*-NN-*.png` | Every state of both situations: Steps 2–5, all readings, your own, every Step 4 choice, Step 5 before and after rating. |

## Verification

- **The two CS3 Lab specs:** 95 tests pass. One test was updated: it lists what's drawn before any explanation is looked at, and now includes the region's new edge.
- **Full web suite:** 1747 tests in 103 files pass.
- **Integrity** is unchanged and still tested for both situations:
  - what happened is identical in every state;
  - nothing appears before the Step 2 rating;
  - readings are equal and cite only their own statements;
  - possibles are never solid;
  - steps reveal nothing;
  - Step 5 waits for the rating;
  - the domain-word audit passes.

## Still limited (honestly)

1. **Below 1400 px the picture is under the steps.** At 1024 × 768 and 1280 × 800 a person scrolls down from the question to the picture. It is readable there, but not beside the question. Where the picture sits in CS3's own layout is a question for the integration proposal.
2. **"bad idea" and "waiting" stay close** (both empty speech shapes, told apart by place). As you said, I didn't force a difference that would need invented information. The captions carry it.
3. **The calendar's days** are told apart by faint tints (see **Contrast**).
4. **Live motion was seen headless, not by a person.** Timings and frame counts are measured. How the fades feel is still for you to judge in a window.
5. **Forced-colours mode** isn't checked.
6. **Leave and the Step 5 frame** are unchanged (questions carried forward below).

## Carried forward to the integration proposal (unchanged here, as you asked)

- **The manager's agency.** "The manager moved it" can't be stated without a contract change; the caption carries it.
- **Unresolved psychological wording:**
  - the text alternatives;
  - "The group", "?" and the Lab's own hints;
  - whether "Leave" shows anything;
  - what the Step 5 frame should do.
- **CS3's existing focus loss** after "Done".
- **Where the picture sits** in CS3's layout on smaller windows (limitation 1).

## Open questions for you

1. Is the refined Stage 1b approved? If yes, I'll write the CS3 integration **proposal** (a plan, nothing changed in CS3).
2. Is the stacked layout below 1400 px acceptable for the Lab, or should the picture come first there? Putting it first would put it before the questions for keyboard users too.
3. Should the calendar's days get outlines, so each day passes 3:1? That would change a calendar object other Lab scenes share.
