# Visual reviews

The review log (`visual-policy.md` §9.6). Each entry records a human review of a visual item: who reviewed it, what was seen, the verdict, and the screenshot baselines it approves. **Baselines change only with an accepted entry that names them** (`visual-system.md` §10). The list of accepted compositions (`web/src/app/pages/lab/lab-baselines.ts`) names the entries behind each composition's images, and a test checks it against this log: every image named by an accepted entry, every entry's images present, and none left stale by a version this log hasn't accepted.

---

## Entry 1 · R2 Composition · `mcii.path@3` (static states)

| | |
|---|---|
| **Date** | 2026-11-08 |
| **Review** | R2 Composition, the static states. The transitions are reviewed separately (entry 2, once motion is built) |
| **Reviewers** | You (visual quality, concept, product fit) |
| **Still needed** | The psychology-trained reviewer (psychological suitability, with a veto; `visual-policy.md` §9.2), in the integrated exercise in the test environment, before your merge to production (workflow revised 2026-11-08) |
| **Item** | Scene `mcii.path@3`, theme `action@1`, frame `banner` |
| **States seen** | `future`, `contrast`, `plan`, `aside`, in light and dark, side by side with the picture participants see now (`builtin.v1`), in the Visual Lab |
| **Tiers seen** | Full. The tiers look the same while the scene has no motion. Forced colours were checked by the automated run (axe), not reviewed by eye |

### How it got here
| Version | Your review | What changed |
|---|---|---|
| `@1` | The layered landscape added complexity without meaning; the original picture communicated better | `@2` keeps the original's composition, with no landscape. New principle: every element earns its place (`visual-policy.md` principle 6) |
| `@2` | In "set aside", the wish turned grey. The wish stands for hope and aspiration and shouldn't look like loss | `@3` keeps the wish in its colour in every state; only the path to it gets quieter. New rule: hope-bearing elements keep their colour (`visual-policy.md` §3.9) |
| `@3` | The set-aside state is distinct enough: the step's own words carry the decision. Approved all | — |

**Note (2026-11-08):** `@4` adds motion between the states and changes nothing in them. Its states still match these baselines, which the browser tests check.

### Scores
Not scored per criterion: you approved the comparison as a whole ("I approve all"). Two criteria were decided explicitly along the way:
- **Purpose (principle 6):** every element is explained in the Lab's purpose table; the landscape was removed because it served no purpose.
- **Scientific appropriateness, no judgement (§5) and colour (§3.9):** the wish keeps its colour when set aside.

### Verdict
**Accept** (yours). The psychology-trained reviewer's review follows in the test environment, before your merge.

### Baselines approved
In `web/e2e/visual-lab.spec.ts-snapshots/`, checked by `e2e/visual-lab.spec.ts` ("approved baselines"):

| State | Light | Dark | Forced colours |
|---|---|---|---|
| `future` | `mcii-path-future-light-win32.png` | `mcii-path-future-dark-win32.png` | `mcii-path-future-forced-win32.png` |
| `contrast` | `mcii-path-contrast-light-win32.png` | `mcii-path-contrast-dark-win32.png` | `mcii-path-contrast-forced-win32.png` |
| `plan` | `mcii-path-plan-light-win32.png` | `mcii-path-plan-dark-win32.png` | `mcii-path-plan-forced-win32.png` |
| `aside` | `mcii-path-aside-light-win32.png` | `mcii-path-aside-dark-win32.png` | `mcii-path-aside-forced-win32.png` |

---

## Entry 2 · R2 Composition · `mcii.path@4` (transitions)

| | |
|---|---|
| **Date** | 2026-11-08 |
| **Review** | R2 Composition, the transitions (MCII step 4c) |
| **Reviewers** | You (visual quality, concept, product fit) |
| **Item** | Scene `mcii.path@4`, theme `action@1`; states unchanged from `@3` (entry 1) |
| **Transitions seen** | `future → contrast` (the wall rises; the wish eases to equal weight), `contrast → plan` (the bridge is drawn left to right), `contrast → aside` (the path eases lighter; the wall goes at once), in light and dark, full and reduced motion, replayed in the Visual Lab |

### Verdict
**Accept** (yours): all three transitions.

### Baselines approved
None new: motion has no static baseline. The browser tests check that each transition ends on entry 1's approved states, and that nothing moves under reduced motion.

**Re-captured with step 4d (2026-11-08), no change to any drawing:** removing the old picture from the Lab moved the figures on the page, which shifted their anti-aliasing. The 12 baselines from entry 1 (same file names) are now captured on a fixed surface, 480 px wide at the page's top left, so the Lab's layout can't affect them again. The scene, its states and their drawing markup are unchanged (`mcii.path@4`, states as `@3`). Look at them when you review the step 4d changes.

### Next
The scene is integrated into the MCII exercise on the development branch (MCII step 4d). R3 (you, in context) and the psychology-trained reviewer's review of psychological suitability happen in the test environment, before you merge to production (`visual-policy.md` §9.2).

---

## Entry 3 · R2 Composition · `cs2.cause-map@1` (instrument)

| | |
|---|---|
| **Date** | 2026-11-09 |
| **Review** | R2 Composition, in the Visual Lab |
| **Reviewers** | You (visual quality, concept, product fit) |
| **Still needed** | R3 (you, in the integrated exercise) and the psychology-trained reviewer (psychological suitability, with a veto; `visual-policy.md` §9.2), in the test environment, before your merge to production |
| **Item** | Instrument `cs2.cause-map@1`, theme `cognitive@1`, drawn from the exercise's answers (`cs2-visual-proposal.md` §5.5; decisions C1–C5) |
| **Answer sets seen** | Five, in light and dark: `start` (every cause in the middle, cause 1 being placed), `placing` (cause 2 being placed), `spread`, `heavy` (every cause in one corner), `six` (six causes in one place, at the edge). Forced colours were checked by the automated run (axe) and are in the baselines |

### Open question settled
**The midlines stay solid.** They read more firmly than the old light dashes. A dash means "intended, not done" on the platform, and the solid lines meet S1's 3:1 contrast for figure lines (the old ones were about 1.4:1). No lighter reference-line role is added.

### Verdict
**Accept** (yours), as built, with solid midlines.

### Baselines approved
In `web/e2e/visual-lab.spec.ts-snapshots/`, checked by `e2e/visual-lab.spec.ts` ("approved baselines"), each captured on the fixed 480-px surface:

| Answer set | Light | Dark | Forced colours |
|---|---|---|---|
| `start` | `cs2-cause-map-start-light-win32.png` | `cs2-cause-map-start-dark-win32.png` | `cs2-cause-map-start-forced-win32.png` |
| `placing` | `cs2-cause-map-placing-light-win32.png` | `cs2-cause-map-placing-dark-win32.png` | `cs2-cause-map-placing-forced-win32.png` |
| `spread` | `cs2-cause-map-spread-light-win32.png` | `cs2-cause-map-spread-dark-win32.png` | `cs2-cause-map-spread-forced-win32.png` |
| `heavy` | `cs2-cause-map-heavy-light-win32.png` | `cs2-cause-map-heavy-dark-win32.png` | `cs2-cause-map-heavy-forced-win32.png` |
| `six` | `cs2-cause-map-six-light-win32.png` | `cs2-cause-map-six-dark-win32.png` | `cs2-cause-map-six-forced-win32.png` |

### Next
The instrument is already integrated into CS2 on the development branch. R3 and the psychology-trained reviewer's review happen in the test environment, before you merge. CS2's own release gates (the content review and full texts; `cognitive-shifts-design.md` §9) are unchanged.

---

## Entry 4 · R2 Composition · `camera-angle.room@2` (spatial view)

| | |
|---|---|
| **Date** | 2026-11-16 |
| **Review** | R2 Composition, in the Visual Lab |
| **Reviewers** | You (visual quality, concept, product fit) |
| **Still needed** | **R1 of the `shaded` material**: a separate gate, not implied by this verdict. Then R3 (you, in the integrated exercise) and the psychology-trained reviewer (psychological suitability, with a veto; `visual-policy.md` §7 and §9.2), in the test environment, before your merge to production |
| **Item** | Instrument `camera-angle.room@2`, theme `cognitive@1`, drawn moving by the viewpoint figure (`camera-angle-design.md` §3) |
| **Seen** | The four positions, in light and dark |

### How it got here
| Version | Your review | What changed |
|---|---|---|
| `camera-angle.view@1` | An ellipse on a slider read as a UI component, not as a change of perspective. Rejected 2026-11-14 | Three directions prototyped in the Lab; you chose the room |
| `room@1` | Approved 2026-11-15 | A refinement pass: "You" from position 1, the forearms, one coherent move out of your own eyes, what lies beyond the walls, the moment's room as the subject, the floor edges, a quieter door, and distant people's legs closing gradually |
| `room@2` | Approved for the exercise | — |

### Verdict
**Accept** (yours). The four positions communicate the intended progression: your own eyes, then an observer's view, then a wider view of the surroundings. **One generic room** is kept rather than several settings. The stand-in explanation must be explicit where the figure first appears, so people don't take the drawing for a reproduction of their own memory (`camera-angle-design.md` §9.9).

### Baselines approved
None in this entry. The room's still positions are checked by the parity suite (`room.0`–`room.3`), which compares SVG with canvas, not against approved images. No screenshot baselines were proposed or approved.

### Next
R1 of `shaded`. Stage 2 is not authorized by this verdict (`camera-angle-design.md` §7, gate 1).

---

## Entry 5 · R1 Visual language · the `shaded` material

| | |
|---|---|
| **Date** | 2026-11-16 |
| **Review** | R1 Visual language, the `shaded` material (`visual-language.md` §5), reviewed separately from the room (entry 4) |
| **Reviewers** | You |
| **Item** | The material and its tokens, `--vis-{far,mid,near,context,subject}-face{-lit,,-shade}`, in light and dark |
| **Seen** | The review sheet's "Shaded surfaces" in all five areas, light and dark, and the room at position 2 in light and dark (as images captured from the Lab) |

### Verdict
**Approve** (yours), as built:
- walls, floor and furniture tinted in the area colour
- other people neutral
- you in the area colour

No token changes.

### Baselines approved
None. The sheet's shaded figures are checked by the parity suite (`sheet.shaded.<area>`), not against approved images.

### Next
Stage 2 of "Change the camera angle" was authorized the same day (`camera-angle-design.md` §7, gate 1).

---

## Entry 6 · R1 Visual language · theme `cognitive@2` (soft blue)

| | |
|---|---|
| **Date** | 2026-11-16 |
| **Review** | R1 Visual language: the Cognitive shifts area ramp (`visual-language.md` §3.2–§3.3) |
| **Reviewers** | You |
| **Item** | Theme `cognitive@2`: the `cognitive` ramp in `styling/tokens.css`, which every Cognitive shifts figure and instrument takes its colour from. Theme version 1 → 2 |
| **Seen** | Chat previews of the Cognitive shifts area page and its four card figures in the soft blue, light and dark. You then approved the plan that names the ramp values |

### What you asked for
Replace violet everywhere in Cognitive shifts with a calm, peaceful blue: soft, gentle and reassuring, with nothing aggressive, oversaturated or electric. Use subtle variations for lines, dots and frames, and keep text clearly readable.

### What changed
| Step | 050 | 100 | 200 | 300 | 400 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|
| Was (violet) | `#f8f5ff` | `#f0e9ff` | `#e0d3fb` | `#c9b5f1` | `#b093e4` | `#7955b0` | `#614190` | `#49316c` | `#312249` | `#221832` |
| Now (soft blue) | `#f4f8fc` | `#e6eff8` | `#cddff0` | `#a9c7e4` | `#84abd2` | `#4a78a8` | `#3a6190` | `#2d4b6f` | `#20354f` | `#172638` |

- **Hue and chroma:** OKLCH *H* ≈ 250, peak *C* ≈ 0.09 (computed). Action's peak is 0.16 and the UI accent's is 0.18, so controls stay the strongest colour on the page (`visual-language.md` §3.2).
- **Contrast:** the subject line (600) is 4.6:1 on white and 4.3:1 on the area's lightest tone; in dark, 300 is 10.1:1 on the page. `styling.spec.ts` checks every pair and passes.
- **Unchanged:** the page's own tokens (links, buttons, borders, text), every role mapping, and every other area.

### Verdict
**Approve** (yours), for the direction and the values, as given in chat on 2026-11-16 and in the approved plan.

### Baselines re-captured, not yet seen by you
`cs2.cause-map@1` is drawn in the `cognitive` theme, so its 15 approved images (entry 3) were captured again under `cognitive@2`. Four changed: `start` and `placing`, light and dark, where the cause being placed is drawn in the area colour (`cs2-cause-map-{start,placing}-{light,dark}-win32.png`). The other eleven draw no area colour and are unchanged. The composition and the file names are unchanged; only the colour moved. The geometry is the one entry 3 accepted. **Still needed:** look at the cause map, and at `camera-angle.room@3` (which has no baselines), in the Lab, in the new blue. If either reads wrong, the ramp steps change here and the images are captured again.

### Found by the parity suite, and fixed: `camera-angle.room@3`
At ×1.5, `room.3` (light) had one pixel that differed by 4 between SVG and canvas; the tolerance is 3. Two faces of one piece of furniture, in the same tone, met edge to edge over a person, and anti-aliasing left a hairline of the person showing through the seam. With violet the hairline crossed the edge detector's threshold and was skipped; in the soft blue it doesn't. The cause was the seam, not the ramp. **Fix, at your request (2026-11-16):** every face of the room now reaches a third of a unit past its own edges (`FACE_GROW` in `room.ts`), so neighbouring faces overlap instead of meeting. That's `camera-angle.room@3`. Nothing else changes, and a third of a unit is too small to see. The whole parity suite passes. **Still needed:** a look at `room@3` in the Lab. It's a new version of the composition entry 4 accepted at `@2`, and entry 4's verdict doesn't cover it until you've looked.

### Next
The nine card figures (`visual-system.md` §17, row 13) are waiting for your R2. None has baselines until you accept it.


---

## Entry 7 · R2 Composition · `cs3.situation@1` (CS3 in place)

| | |
|---|---|
| **Date** | 2026-12-04 (drafted); verdict 2026-12-07 |
| **Review** | R2 Composition, in the Visual Lab (`/lab/cs3`) and as images |
| **Reviewers** | You (visual quality, concept, product fit) |
| **Still needed** | R3 (you, in the integrated exercise) and the psychology-trained reviewer (psychological suitability, with a veto; `visual-policy.md` §9.2), in the test environment, before your merge to production. The content review of every draft word (`cs3-phase-a.md` §5) |
| **Item** | Composition `cs3.situation@1`, theme `cognitive@2`: CS3's Steps 2–5 in one scene that stays in place, for each of CS3's six situations, composed from each situation's S12 meaning (`cs3-integration-proposal.md`; `cs3-phase-a.md`) |
| **States to see** | For each situation, 15: Step 2; Step 3 with none looked at, each of the six readings, and your own explanation; Step 4 with none chosen, ask, check, wait and leave; Step 5 after the rating. In light, dark and forced colours, full and reduced motion |

### How it got here
| Stage | Your review | What changed |
|---|---|---|
| 1a (2026-12-03) | Reviewed | The in-place direction for the moved meeting |
| 1b, refined (2026-12-03) | Approved; integration proposal asked for | The group chat; the "?" mark, the group's spacing, readable sizes, measured contrast, recorded motion |
| Phase A (2026-12-04) | "Fix figures first" (the parity suite's findings) | The viewer in the area colour; drawn figures only; no typed words in the picture; calendar days outlined; the four other situations; one composition name; the figures reshaped so SVG and canvas draw them alike (round hands and feet, one shape each), and two canvas fixes in the engine (`cs3-phase-a.md` §1) |

### Verdict
**Accept** (yours, 2026-12-07), as built, after looking at it in the Lab (`/lab/cs3`) and at the candidate images. The findings in `cs3-phase-a.md` §7 stay open as written, and none blocks this verdict:
- the event card's edge in forced colours;
- readings about a mind drawn weakly, by design;
- teacher and essay alike in Step 2.

### Baselines approved
In `web/e2e/visual-lab.spec.ts-snapshots/`, checked by `e2e/visual-lab.spec.ts` ("approved baselines"), each drawn by the parity harness on the 960-px surface (CS3's column width).
- **Count:** 90 states × 3 schemes = 270 images.
- **States:** the parity cases `cs3.<state>`.
- **Source:** copied unchanged from the candidates in `docs/cs3-stage-1c/baselines/`.

| State | Light | Dark | Forced colours |
|---|---|---|---|
| `teacher_note.event` | `cs3-situation-teacher-note-event-light-win32.png` | `cs3-situation-teacher-note-event-dark-win32.png` | `cs3-situation-teacher-note-event-forced-win32.png` |
| `teacher_note.explore` | `cs3-situation-teacher-note-explore-light-win32.png` | `cs3-situation-teacher-note-explore-dark-win32.png` | `cs3-situation-teacher-note-explore-forced-win32.png` |
| `teacher_note.explore-in_person` | `cs3-situation-teacher-note-explore-in-person-light-win32.png` | `cs3-situation-teacher-note-explore-in-person-dark-win32.png` | `cs3-situation-teacher-note-explore-in-person-forced-win32.png` |
| `teacher_note.explore-bad_grade` | `cs3-situation-teacher-note-explore-bad-grade-light-win32.png` | `cs3-situation-teacher-note-explore-bad-grade-dark-win32.png` | `cs3-situation-teacher-note-explore-bad-grade-forced-win32.png` |
| `teacher_note.explore-several` | `cs3-situation-teacher-note-explore-several-light-win32.png` | `cs3-situation-teacher-note-explore-several-dark-win32.png` | `cs3-situation-teacher-note-explore-several-forced-win32.png` |
| `teacher_note.explore-fix` | `cs3-situation-teacher-note-explore-fix-light-win32.png` | `cs3-situation-teacher-note-explore-fix-dark-win32.png` | `cs3-situation-teacher-note-explore-fix-forced-win32.png` |
| `teacher_note.explore-liked` | `cs3-situation-teacher-note-explore-liked-light-win32.png` | `cs3-situation-teacher-note-explore-liked-dark-win32.png` | `cs3-situation-teacher-note-explore-liked-forced-win32.png` |
| `teacher_note.explore-unnamed` | `cs3-situation-teacher-note-explore-unnamed-light-win32.png` | `cs3-situation-teacher-note-explore-unnamed-dark-win32.png` | `cs3-situation-teacher-note-explore-unnamed-forced-win32.png` |
| `teacher_note.explore-own` | `cs3-situation-teacher-note-explore-own-light-win32.png` | `cs3-situation-teacher-note-explore-own-dark-win32.png` | `cs3-situation-teacher-note-explore-own-forced-win32.png` |
| `teacher_note.step` | `cs3-situation-teacher-note-step-light-win32.png` | `cs3-situation-teacher-note-step-dark-win32.png` | `cs3-situation-teacher-note-step-forced-win32.png` |
| `teacher_note.step-ask` | `cs3-situation-teacher-note-step-ask-light-win32.png` | `cs3-situation-teacher-note-step-ask-dark-win32.png` | `cs3-situation-teacher-note-step-ask-forced-win32.png` |
| `teacher_note.step-check` | `cs3-situation-teacher-note-step-check-light-win32.png` | `cs3-situation-teacher-note-step-check-dark-win32.png` | `cs3-situation-teacher-note-step-check-forced-win32.png` |
| `teacher_note.step-wait` | `cs3-situation-teacher-note-step-wait-light-win32.png` | `cs3-situation-teacher-note-step-wait-dark-win32.png` | `cs3-situation-teacher-note-step-wait-forced-win32.png` |
| `teacher_note.step-leave` | `cs3-situation-teacher-note-step-leave-light-win32.png` | `cs3-situation-teacher-note-step-leave-dark-win32.png` | `cs3-situation-teacher-note-step-leave-forced-win32.png` |
| `teacher_note.close` | `cs3-situation-teacher-note-close-light-win32.png` | `cs3-situation-teacher-note-close-dark-win32.png` | `cs3-situation-teacher-note-close-forced-win32.png` |
| `no_reply.event` | `cs3-situation-no-reply-event-light-win32.png` | `cs3-situation-no-reply-event-dark-win32.png` | `cs3-situation-no-reply-event-forced-win32.png` |
| `no_reply.explore` | `cs3-situation-no-reply-explore-light-win32.png` | `cs3-situation-no-reply-explore-dark-win32.png` | `cs3-situation-no-reply-explore-forced-win32.png` |
| `no_reply.explore-busy` | `cs3-situation-no-reply-explore-busy-light-win32.png` | `cs3-situation-no-reply-explore-busy-dark-win32.png` | `cs3-situation-no-reply-explore-busy-forced-win32.png` |
| `no_reply.explore-dont_want` | `cs3-situation-no-reply-explore-dont-want-light-win32.png` | `cs3-situation-no-reply-explore-dont-want-dark-win32.png` | `cs3-situation-no-reply-explore-dont-want-forced-win32.png` |
| `no_reply.explore-properly` | `cs3-situation-no-reply-explore-properly-light-win32.png` | `cs3-situation-no-reply-explore-properly-dark-win32.png` | `cs3-situation-no-reply-explore-properly-forced-win32.png` |
| `no_reply.explore-bothered` | `cs3-situation-no-reply-explore-bothered-light-win32.png` | `cs3-situation-no-reply-explore-bothered-dark-win32.png` | `cs3-situation-no-reply-explore-bothered-forced-win32.png` |
| `no_reply.explore-forgot` | `cs3-situation-no-reply-explore-forgot-light-win32.png` | `cs3-situation-no-reply-explore-forgot-dark-win32.png` | `cs3-situation-no-reply-explore-forgot-forced-win32.png` |
| `no_reply.explore-unnamed` | `cs3-situation-no-reply-explore-unnamed-light-win32.png` | `cs3-situation-no-reply-explore-unnamed-dark-win32.png` | `cs3-situation-no-reply-explore-unnamed-forced-win32.png` |
| `no_reply.explore-own` | `cs3-situation-no-reply-explore-own-light-win32.png` | `cs3-situation-no-reply-explore-own-dark-win32.png` | `cs3-situation-no-reply-explore-own-forced-win32.png` |
| `no_reply.step` | `cs3-situation-no-reply-step-light-win32.png` | `cs3-situation-no-reply-step-dark-win32.png` | `cs3-situation-no-reply-step-forced-win32.png` |
| `no_reply.step-ask` | `cs3-situation-no-reply-step-ask-light-win32.png` | `cs3-situation-no-reply-step-ask-dark-win32.png` | `cs3-situation-no-reply-step-ask-forced-win32.png` |
| `no_reply.step-check` | `cs3-situation-no-reply-step-check-light-win32.png` | `cs3-situation-no-reply-step-check-dark-win32.png` | `cs3-situation-no-reply-step-check-forced-win32.png` |
| `no_reply.step-wait` | `cs3-situation-no-reply-step-wait-light-win32.png` | `cs3-situation-no-reply-step-wait-dark-win32.png` | `cs3-situation-no-reply-step-wait-forced-win32.png` |
| `no_reply.step-leave` | `cs3-situation-no-reply-step-leave-light-win32.png` | `cs3-situation-no-reply-step-leave-dark-win32.png` | `cs3-situation-no-reply-step-leave-forced-win32.png` |
| `no_reply.close` | `cs3-situation-no-reply-close-light-win32.png` | `cs3-situation-no-reply-close-dark-win32.png` | `cs3-situation-no-reply-close-forced-win32.png` |
| `meeting_moved.event` | `cs3-situation-meeting-moved-event-light-win32.png` | `cs3-situation-meeting-moved-event-dark-win32.png` | `cs3-situation-meeting-moved-event-forced-win32.png` |
| `meeting_moved.explore` | `cs3-situation-meeting-moved-explore-light-win32.png` | `cs3-situation-meeting-moved-explore-dark-win32.png` | `cs3-situation-meeting-moved-explore-forced-win32.png` |
| `meeting_moved.explore-slot` | `cs3-situation-meeting-moved-explore-slot-light-win32.png` | `cs3-situation-meeting-moved-explore-slot-dark-win32.png` | `cs3-situation-meeting-moved-explore-slot-forced-win32.png` |
| `meeting_moved.explore-bad_coming` | `cs3-situation-meeting-moved-explore-bad-coming-light-win32.png` | `cs3-situation-meeting-moved-explore-bad-coming-dark-win32.png` | `cs3-situation-meeting-moved-explore-bad-coming-forced-win32.png` |
| `meeting_moved.explore-attention` | `cs3-situation-meeting-moved-explore-attention-light-win32.png` | `cs3-situation-meeting-moved-explore-attention-dark-win32.png` | `cs3-situation-meeting-moved-explore-attention-forced-win32.png` |
| `meeting_moved.explore-pressure` | `cs3-situation-meeting-moved-explore-pressure-light-win32.png` | `cs3-situation-meeting-moved-explore-pressure-dark-win32.png` | `cs3-situation-meeting-moved-explore-pressure-forced-win32.png` |
| `meeting_moved.explore-priority` | `cs3-situation-meeting-moved-explore-priority-light-win32.png` | `cs3-situation-meeting-moved-explore-priority-dark-win32.png` | `cs3-situation-meeting-moved-explore-priority-forced-win32.png` |
| `meeting_moved.explore-unnamed` | `cs3-situation-meeting-moved-explore-unnamed-light-win32.png` | `cs3-situation-meeting-moved-explore-unnamed-dark-win32.png` | `cs3-situation-meeting-moved-explore-unnamed-forced-win32.png` |
| `meeting_moved.explore-own` | `cs3-situation-meeting-moved-explore-own-light-win32.png` | `cs3-situation-meeting-moved-explore-own-dark-win32.png` | `cs3-situation-meeting-moved-explore-own-forced-win32.png` |
| `meeting_moved.step` | `cs3-situation-meeting-moved-step-light-win32.png` | `cs3-situation-meeting-moved-step-dark-win32.png` | `cs3-situation-meeting-moved-step-forced-win32.png` |
| `meeting_moved.step-ask` | `cs3-situation-meeting-moved-step-ask-light-win32.png` | `cs3-situation-meeting-moved-step-ask-dark-win32.png` | `cs3-situation-meeting-moved-step-ask-forced-win32.png` |
| `meeting_moved.step-check` | `cs3-situation-meeting-moved-step-check-light-win32.png` | `cs3-situation-meeting-moved-step-check-dark-win32.png` | `cs3-situation-meeting-moved-step-check-forced-win32.png` |
| `meeting_moved.step-wait` | `cs3-situation-meeting-moved-step-wait-light-win32.png` | `cs3-situation-meeting-moved-step-wait-dark-win32.png` | `cs3-situation-meeting-moved-step-wait-forced-win32.png` |
| `meeting_moved.step-leave` | `cs3-situation-meeting-moved-step-leave-light-win32.png` | `cs3-situation-meeting-moved-step-leave-dark-win32.png` | `cs3-situation-meeting-moved-step-leave-forced-win32.png` |
| `meeting_moved.close` | `cs3-situation-meeting-moved-close-light-win32.png` | `cs3-situation-meeting-moved-close-dark-win32.png` | `cs3-situation-meeting-moved-close-forced-win32.png` |
| `no_reactions.event` | `cs3-situation-no-reactions-event-light-win32.png` | `cs3-situation-no-reactions-event-dark-win32.png` | `cs3-situation-no-reactions-event-forced-win32.png` |
| `no_reactions.explore` | `cs3-situation-no-reactions-explore-light-win32.png` | `cs3-situation-no-reactions-explore-dark-win32.png` | `cs3-situation-no-reactions-explore-forced-win32.png` |
| `no_reactions.explore-buried` | `cs3-situation-no-reactions-explore-buried-light-win32.png` | `cs3-situation-no-reactions-explore-buried-dark-win32.png` | `cs3-situation-no-reactions-explore-buried-forced-win32.png` |
| `no_reactions.explore-bad_idea` | `cs3-situation-no-reactions-explore-bad-idea-light-win32.png` | `cs3-situation-no-reactions-explore-bad-idea-dark-win32.png` | `cs3-situation-no-reactions-explore-bad-idea-forced-win32.png` |
| `no_reactions.explore-waiting` | `cs3-situation-no-reactions-explore-waiting-light-win32.png` | `cs3-situation-no-reactions-explore-waiting-dark-win32.png` | `cs3-situation-no-reactions-explore-waiting-forced-win32.png` |
| `no_reactions.explore-unclear` | `cs3-situation-no-reactions-explore-unclear-light-win32.png` | `cs3-situation-no-reactions-explore-unclear-dark-win32.png` | `cs3-situation-no-reactions-explore-unclear-forced-win32.png` |
| `no_reactions.explore-agree` | `cs3-situation-no-reactions-explore-agree-light-win32.png` | `cs3-situation-no-reactions-explore-agree-dark-win32.png` | `cs3-situation-no-reactions-explore-agree-forced-win32.png` |
| `no_reactions.explore-unnamed` | `cs3-situation-no-reactions-explore-unnamed-light-win32.png` | `cs3-situation-no-reactions-explore-unnamed-dark-win32.png` | `cs3-situation-no-reactions-explore-unnamed-forced-win32.png` |
| `no_reactions.explore-own` | `cs3-situation-no-reactions-explore-own-light-win32.png` | `cs3-situation-no-reactions-explore-own-dark-win32.png` | `cs3-situation-no-reactions-explore-own-forced-win32.png` |
| `no_reactions.step` | `cs3-situation-no-reactions-step-light-win32.png` | `cs3-situation-no-reactions-step-dark-win32.png` | `cs3-situation-no-reactions-step-forced-win32.png` |
| `no_reactions.step-ask` | `cs3-situation-no-reactions-step-ask-light-win32.png` | `cs3-situation-no-reactions-step-ask-dark-win32.png` | `cs3-situation-no-reactions-step-ask-forced-win32.png` |
| `no_reactions.step-check` | `cs3-situation-no-reactions-step-check-light-win32.png` | `cs3-situation-no-reactions-step-check-dark-win32.png` | `cs3-situation-no-reactions-step-check-forced-win32.png` |
| `no_reactions.step-wait` | `cs3-situation-no-reactions-step-wait-light-win32.png` | `cs3-situation-no-reactions-step-wait-dark-win32.png` | `cs3-situation-no-reactions-step-wait-forced-win32.png` |
| `no_reactions.step-leave` | `cs3-situation-no-reactions-step-leave-light-win32.png` | `cs3-situation-no-reactions-step-leave-dark-win32.png` | `cs3-situation-no-reactions-step-leave-forced-win32.png` |
| `no_reactions.close` | `cs3-situation-no-reactions-close-light-win32.png` | `cs3-situation-no-reactions-close-dark-win32.png` | `cs3-situation-no-reactions-close-forced-win32.png` |
| `essay_comment.event` | `cs3-situation-essay-comment-event-light-win32.png` | `cs3-situation-essay-comment-event-dark-win32.png` | `cs3-situation-essay-comment-event-forced-win32.png` |
| `essay_comment.explore` | `cs3-situation-essay-comment-explore-light-win32.png` | `cs3-situation-essay-comment-explore-dark-win32.png` | `cs3-situation-essay-comment-explore-forced-win32.png` |
| `essay_comment.explore-marking` | `cs3-situation-essay-comment-explore-marking-light-win32.png` | `cs3-situation-essay-comment-explore-marking-dark-win32.png` | `cs3-situation-essay-comment-explore-marking-forced-win32.png` |
| `essay_comment.explore-all_wrong` | `cs3-situation-essay-comment-explore-all-wrong-light-win32.png` | `cs3-situation-essay-comment-explore-all-wrong-dark-win32.png` | `cs3-situation-essay-comment-explore-all-wrong-forced-win32.png` |
| `essay_comment.explore-challenge` | `cs3-situation-essay-comment-explore-challenge-light-win32.png` | `cs3-situation-essay-comment-explore-challenge-dark-win32.png` | `cs3-situation-essay-comment-explore-challenge-forced-win32.png` |
| `essay_comment.explore-pushes` | `cs3-situation-essay-comment-explore-pushes-light-win32.png` | `cs3-situation-essay-comment-explore-pushes-dark-win32.png` | `cs3-situation-essay-comment-explore-pushes-forced-win32.png` |
| `essay_comment.explore-sharpen` | `cs3-situation-essay-comment-explore-sharpen-light-win32.png` | `cs3-situation-essay-comment-explore-sharpen-dark-win32.png` | `cs3-situation-essay-comment-explore-sharpen-forced-win32.png` |
| `essay_comment.explore-unnamed` | `cs3-situation-essay-comment-explore-unnamed-light-win32.png` | `cs3-situation-essay-comment-explore-unnamed-dark-win32.png` | `cs3-situation-essay-comment-explore-unnamed-forced-win32.png` |
| `essay_comment.explore-own` | `cs3-situation-essay-comment-explore-own-light-win32.png` | `cs3-situation-essay-comment-explore-own-dark-win32.png` | `cs3-situation-essay-comment-explore-own-forced-win32.png` |
| `essay_comment.step` | `cs3-situation-essay-comment-step-light-win32.png` | `cs3-situation-essay-comment-step-dark-win32.png` | `cs3-situation-essay-comment-step-forced-win32.png` |
| `essay_comment.step-ask` | `cs3-situation-essay-comment-step-ask-light-win32.png` | `cs3-situation-essay-comment-step-ask-dark-win32.png` | `cs3-situation-essay-comment-step-ask-forced-win32.png` |
| `essay_comment.step-check` | `cs3-situation-essay-comment-step-check-light-win32.png` | `cs3-situation-essay-comment-step-check-dark-win32.png` | `cs3-situation-essay-comment-step-check-forced-win32.png` |
| `essay_comment.step-wait` | `cs3-situation-essay-comment-step-wait-light-win32.png` | `cs3-situation-essay-comment-step-wait-dark-win32.png` | `cs3-situation-essay-comment-step-wait-forced-win32.png` |
| `essay_comment.step-leave` | `cs3-situation-essay-comment-step-leave-light-win32.png` | `cs3-situation-essay-comment-step-leave-dark-win32.png` | `cs3-situation-essay-comment-step-leave-forced-win32.png` |
| `essay_comment.close` | `cs3-situation-essay-comment-close-light-win32.png` | `cs3-situation-essay-comment-close-dark-win32.png` | `cs3-situation-essay-comment-close-forced-win32.png` |
| `no_hello.event` | `cs3-situation-no-hello-event-light-win32.png` | `cs3-situation-no-hello-event-dark-win32.png` | `cs3-situation-no-hello-event-forced-win32.png` |
| `no_hello.explore` | `cs3-situation-no-hello-explore-light-win32.png` | `cs3-situation-no-hello-explore-dark-win32.png` | `cs3-situation-no-hello-explore-forced-win32.png` |
| `no_hello.explore-didnt_see` | `cs3-situation-no-hello-explore-didnt-see-light-win32.png` | `cs3-situation-no-hello-explore-didnt-see-dark-win32.png` | `cs3-situation-no-hello-explore-didnt-see-forced-win32.png` |
| `no_hello.explore-dont_like` | `cs3-situation-no-hello-explore-dont-like-light-win32.png` | `cs3-situation-no-hello-explore-dont-like-dark-win32.png` | `cs3-situation-no-hello-explore-dont-like-forced-win32.png` |
| `no_hello.explore-lost_thought` | `cs3-situation-no-hello-explore-lost-thought-light-win32.png` | `cs3-situation-no-hello-explore-lost-thought-dark-win32.png` | `cs3-situation-no-hello-explore-lost-thought-forced-win32.png` |
| `no_hello.explore-annoyed` | `cs3-situation-no-hello-explore-annoyed-light-win32.png` | `cs3-situation-no-hello-explore-annoyed-dark-win32.png` | `cs3-situation-no-hello-explore-annoyed-forced-win32.png` |
| `no_hello.explore-awkward` | `cs3-situation-no-hello-explore-awkward-light-win32.png` | `cs3-situation-no-hello-explore-awkward-dark-win32.png` | `cs3-situation-no-hello-explore-awkward-forced-win32.png` |
| `no_hello.explore-unnamed` | `cs3-situation-no-hello-explore-unnamed-light-win32.png` | `cs3-situation-no-hello-explore-unnamed-dark-win32.png` | `cs3-situation-no-hello-explore-unnamed-forced-win32.png` |
| `no_hello.explore-own` | `cs3-situation-no-hello-explore-own-light-win32.png` | `cs3-situation-no-hello-explore-own-dark-win32.png` | `cs3-situation-no-hello-explore-own-forced-win32.png` |
| `no_hello.step` | `cs3-situation-no-hello-step-light-win32.png` | `cs3-situation-no-hello-step-dark-win32.png` | `cs3-situation-no-hello-step-forced-win32.png` |
| `no_hello.step-ask` | `cs3-situation-no-hello-step-ask-light-win32.png` | `cs3-situation-no-hello-step-ask-dark-win32.png` | `cs3-situation-no-hello-step-ask-forced-win32.png` |
| `no_hello.step-check` | `cs3-situation-no-hello-step-check-light-win32.png` | `cs3-situation-no-hello-step-check-dark-win32.png` | `cs3-situation-no-hello-step-check-forced-win32.png` |
| `no_hello.step-wait` | `cs3-situation-no-hello-step-wait-light-win32.png` | `cs3-situation-no-hello-step-wait-dark-win32.png` | `cs3-situation-no-hello-step-wait-forced-win32.png` |
| `no_hello.step-leave` | `cs3-situation-no-hello-step-leave-light-win32.png` | `cs3-situation-no-hello-step-leave-dark-win32.png` | `cs3-situation-no-hello-step-leave-forced-win32.png` |
| `no_hello.close` | `cs3-situation-no-hello-close-light-win32.png` | `cs3-situation-no-hello-close-dark-win32.png` | `cs3-situation-no-hello-close-forced-win32.png` |

### Next
Phase B (`cs3-integration-proposal.md` §4): the scene in CS3 on the development code, then a stop for R3, the psychology-trained reviewer and the content review, in the test environment. Phase B done 2026-12-07 (`cs3-phase-b.md`); R3 in entry 8.

---

## Entry 8 · R3 In context · `cs3.situation@1` in CS3 ("Not enough to go on")

| | |
|---|---|
| **Date** | 2026-12-07 (verdict); changes done 2026-12-08 |
| **Review** | R3, in the integrated exercise (`visual-policy.md` §9.2), on the development code |
| **Reviewers** | You |
| **Still needed** | The psychology-trained reviewer (psychological suitability, with a veto) and the content review of the v5 words, with the review sheet `cs3-picture-review-form.md`, in the test environment, before your merge to production |
| **Item** | CS3 with its picture, composition `cs3.situation@1`, theme `cognitive@2`, content `cs-not-enough` v5 (`cs3-phase-b.md`) |
| **Seen** | CS3's Steps 2–5 with the picture, and the Phase B report's five points (`cs3-phase-b.md` §5) |

### Verdict
**Accept with changes** (yours, 2026-12-07). The changes, made on 2026-12-08 (`cs3-phase-b.md` §6):
- **Shorter on short windows** (point 5), only as far as readability allows: the picture's smallest words stay at 12 px or more (your choice, "Cap at 12 px floor").
- **The picture announced once** (point 4).
- **A specific `visual_source`** even when the person moves on quickly (point 3), with no change to the architecture or to navigation.

Deferred, by your verdict:
- **Step 5's picture placement** (point 1) goes to the psychology-trained reviewer, as built: after the rating, below the comparison.
- **A picture that stays across steps** (point 2) is kept as a separate improvement candidate, not part of this release.

No baselines change: the changes are in CS3's page and its visual source, not in the composition.

**Your layout revision (2026-12-09; `cs3-phase-b.md` §8):** from 1400 px, the picture on the right of the exercise and in view while it scrolls, with the look buttons under it. Below that, one column as before. At Step 1, the selected situation's picture, what happened only. These are page changes again; the composition and its baselines are unchanged. **No new R2** (your decision, 2026-12-09): Step 1 shows the `event` state already accepted in entry 7, and the approved baselines pass at zero tolerance after the revision. The layout is judged in context, at your R3 of the revision.

### Next
The psychology-trained reviewer and the content review, with `cs3-picture-review-form.md`; then your merge.

---

## Entry 9 · R3 In context · `cs3.situation@1` in CS3, layout revision

| | |
|---|---|
| **Date** | 2026-12-09 |
| **Review** | R3 of the layout revision, in the integrated exercise on the development code (`visual-policy.md` §9.2) |
| **Reviewers** | You |
| **Still needed** | The psychology-trained reviewer (psychological suitability, with a veto) and the content review of the v5 words, with `cs3-picture-review-form.md`, in the test environment, before your merge to production |
| **Item** | CS3 with its picture beside the exercise from 1400 px, and at Step 1 (`cs3-phase-b.md` §8). The composition `cs3.situation@1`, its theme and its baselines are unchanged; no new R2 (your decision, entry 8) |
| **Seen** | The preview, the six situations in `docs/cs3-layout/` (side by side at 1400–1920 px, one column at 1280 and 1024 px, dark), and the 30-run accessibility and safeguard audit (`cs3-phase-b.md` §9) |

### Verdict
**Accept for reviews** (yours, 2026-12-09), as built. Nothing to change before the two reviews. Step 5's placement stays with the psychology-trained reviewer.

**Then, 2026-12-10 (your note):** from 1400 px, the picture's column now starts level with the title instead of below the step heading, so no one scrolls to reach the picture or its look buttons (`cs3-phase-b.md` §8a). Placement only: the picture and its baselines are unchanged, so no R2.

**And (your note, 2026-12-10):** a sideways scrollbar, and the picture too wide for the text. Side by side is now from 1600 px, text and picture 2 : 3, inside the page's own column (`cs3-phase-b.md` §8b). Placement only again: the picture is unchanged, and its words stay at 12 px or more.

**And (your note, 2026-12-10):** side by side, the picture 10% narrower: text and picture 46 : 54 (`cs3-phase-b.md` §8c). The composition is unchanged; shown smaller, its smallest words are about 11 px, below the earlier 12 px floor.

### Next
The psychology-trained reviewer and the content review, with `cs3-picture-review-form.md` (parts A and B). Their outcomes go into `content-review.md` and a new entry here. Then your merges, `test-visual-system` → `test` → `main` (`cs3-phase-b.md` §10).

---

## Entry 10 · Owner approval, for continuing development · CS3 with its picture, and the v5 wording

| | |
|---|---|
| **Date** | 2026-12-10 |
| **Review** | The project owner's approval. Not one of the reviews in `visual-policy.md` §9.1, and it doesn't replace any |
| **Reviewers** | You, as project owner, and the only reviewer at this stage. **No independent or psychology-trained reviewer has seen CS3** |
| **Item** | CS3 with `cs3.situation@1` as it stands in the working tree on 2026-12-10 (entry 9 and its notes: side by side from 1600 px, 46 : 54), and `cs-not-enough.v5.json` |
| **Baselines** | Unchanged (entry 7) |

### Verdict
**Approved, for the purposes of continuing development** (yours). It settles CS3's visual integration and its wording for development. It is not a psychological review, and it doesn't release CS3 to participants.

### Still needed before participants see CS3
- The psychology-trained reviewer, with a veto (`visual-policy.md` §9.2), who also decides Step 5's placement.
- The content review by others than you (`cognitive-shifts-review-plan.md` §2).
- The other release gates: `cs3-phase-b.md` §10.

### Next
Entries 8 and 9 ask for both reviews "before your merge". CS3's first layout reached `test` and `main` on 2026-12-09 without them. For CS3, the reviews now gate the release instead: it is closed in production in code, so a merge shows it to no one.
