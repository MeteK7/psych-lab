# Prepared artwork for the Lab stage

> **Status (2026-12-01):**
> - The pilot ran (§5–6).
> - The full set ran: Run A, and Run B, which was run twice (§7).
> - Ten assets were picked and adopted into the Visual System (§7, "Adopted").
> - No further paid requests without a new approval.
> - Development only: nothing here reaches an exercise, and CS3 is unchanged.

## 1. What it's for
The stage (`/lab/stage`, `web/src/app/pages/lab/stage/`) composes recognizable scenes of what happened and what might explain it. Its people and things are drawn from simple shapes. Prepared artwork replaces those drawings with pictures made once at authoring time and reviewed. At runtime the stage still places, scales, mirrors, switches between and animates them.

## 2. How a picture becomes artwork the stage can use
1. **Generate** (`npm run visuals:generate`, `web/tools/visual-generate/`).
   - **The provider:** the `gemini-image` provider asks for one subject from the closed brief list, in the fixed style (§3).
   - **What it records:** every candidate is a **draft** with its provider, model, brief, seed and licence, and every attempt goes into `attempts.jsonl`.
   - **The caps:** a request count and a cost ceiling, checked before each request.
2. **Trace** (`trace-drafts.spec.ts`, in the same run). Each PNG draft is traced with imagetracerjs (Unlicense) into the three tones. The result is written as `<id>.vector.json` (`VectorAsset`, `scenes/vector-trace.ts`, moved there from `pages/lab/stage/` on 2026-12-07), and its `foot` anchor is the figure's bottom centre.
3. **Review in the Lab.** A person:
   - looks at the traced asset on the stage
   - sets any other anchor (`hand`)
   - approves it or drops it
   - records who approved it and when
4. **Use.** An approved asset is registered in `PREPARED` (`objects.ts`) by what it shows (`person-seated` …). `person()` then places it by its feet (`placeAsset`, `vector-asset.ts`). The drawn figure stays the fallback.

**Each tone is drawn in the `shaded` material,** in the scene's role colours:
- light grey becomes `lit`
- mid grey becomes `base`
- dark grey becomes `shade`

There are no outlines, and the parts meet edge to edge. So the artwork follows the area theme, light and dark, and forced colours, as every other shape does.

## 3. Art direction
- **The look:** flat and modern, with simple rounded shapes and clear silhouettes, in one subject per picture, side view, on plain white.
- **Three greys only:** dark for the main shapes, mid for the side away from the light, light for highlights. No outlines, gradients, cast shadows or texture.
- **People are faceless and neutral:** adults, relaxed, no facial features, no text, no logos. They're stand-ins, not anyone in particular, and the scene's colour roles give them their tone.
- **Scale:** a standing person is 170 units tall at scale 1 on the stage.
- **The exact wording** is the `STYLE_PROMPT` in `gemini-image-provider.ts`, plus one fixed phrase per subject (`SUBJECT_PROMPTS`).

## 4. The asset list (both scenarios)
| Subject | Used in |
|---|---|
| `person-standing` | Bothered; a dependency arrived late; someone not yet known (stays an outline) |
| `person-seated` | Busy; replying properly; the team (off sick); testing |
| `person-walking` | Forgot |
| `person-holding` | Don't want to talk; the scope grew |
| `phone` | What happened (your phone); their phone in four scenes |
| `laptop` | Busy; testing |
| `desk`, `chair` | Busy; replying properly; testing; the team |
| `bag`, `parcel` | Forgot; a dependency arrived late |
| `calendar` | What happened (the release) |

Messages, cards, flags, bars and the day passing stay drawn, because they're simple by nature.

## 5. The pilot (approved and run 2026-12-01)
**What it would send:**
- **Model:** `gemini-3.1-flash-image` (Gemini 3.1 Flash Image, stable since 2026-05-28), at 1K, $0.067 per image (pricing page, checked 2026-12-01). The preview id first planned was due to shut down on 2026-06-25. Google's changelog marks this id deprecated (2026-10-06, no shutdown date) in favour of `gemini-nano-banana-2.1`, which the full set may use, with its own approval.
- **Inputs:** the fixed style plus one fixed phrase, for 6 subjects: `person-standing`, `person-seated`, `person-walking`, `person-holding`, `phone` and `laptop`. No exercise text, no person's words, no personal data.
- **Count:** 2 candidates each, 12 requests, with a hard cap of 12 (`pilot-request.json`).
- **Cost ceiling:** $2. At the listed price the 12 requests come to about $0.80.
- **Purpose:** see whether traced artwork lifts the stage's quality before making the full set (about 30 subjects × 3 candidates, roughly $6, which would need its own approval).

**To run it once approved:** copy `pilot-request.json` over `request.json`, set `GEMINI_API_KEY` in that window, and run `npm run visuals:generate`.

## 6. Pilot result (2026-12-01)
**Spend:** 3 runs, 10–11 requests in all, about $0.67–0.74, inside the approved 12 requests and $2. Run 1 stopped after 1 request (the reply was JPEG). Run 2 lost 3 pictures to the script's 30-second limit. Run 3 returned all 6. The script now re-encodes JPEG to PNG, logs each request before sending it, and writes each picture as soon as it arrives.

**Drafts:** 6, one per subject, traced into lit, base and shade, in `web/src/app/pages/lab/stage/prepared/` (status: draft). The seated picture includes its chair, the walking picture a bag, and the holding picture a phone. The stage doesn't draw those a second time (`carries()` in objects.ts). The tracer now blurs lightly first (`blurradius 2`, `blurdelta 64`), so a picture's grain isn't traced as specks. That halved the walking figure's trace (65 KB to 31 KB).

**Compared on `/lab/stage`** (the "People and things" switch, both scenarios, light and dark): every scene is still valid, with no spacing warnings, and changes within the motion budget (stage.spec.ts checks this in prepared mode). The people read as people, which the drawn figures didn't.

**Limits seen:**
- The holding figure looks at a phone, so where a scene means someone acting on a large thing (the release's board), it reads as looking at a phone. That scene needs a pointing or reaching pose.
- One seated picture is repeated for a whole team, so the figures are identical.
- The open (not yet known) figure is still the drawn outline, in a different style from the prepared people.
- A little grain is left on the walking jacket.
- The phone draft is drawn at an angle and is unused.

## 7. The full set (direction approved 2026-12-01; Run A only)
**What the approval covers:**
- the offline work below
- **Run A only:** 3 standing figures on `gemini-nano-banana-2.1`, after checking its published price

**What it doesn't cover:**
- **Picking a reference:** it lets that figure be sent as an input to the next proposed batch; it doesn't approve that artwork for the app.
- **Run B** (the other people and the props): it needs its own approval. Before it, I present its exact subjects, request count, estimated cost and the budget left.
- **What comes next:** once approved assets exist, the next deliverable is a complete scene with distinct possible interpretations and interactive transitions, then the Gemini free-text path. There's no other large artwork phase until prepared art is shown to improve semantic-to-visual generation.

**The model, checked 2026-12-01** (pricing page, quoted in `IMAGE_MODELS`):
- **Price:** "$0.0336 per 1K image"; input $1.50 per 1M tokens; text and thinking output $7.50 per 1M tokens.
- **Thinking:** this model defaults to "medium" thinking, which is billed. The provider asks for "minimal", which matches the pilot model's default.
- **How the caps count:** each request at $0.0436 (the image plus a $0.01 allowance), until its reply says what it used. From then on the caps use that reply's reported cost.

**Run A** (`web/tools/visual-generate/full-set-a.json`):
- 1 subject (`person-standing`), 3 candidates, no reference.
- Caps: 3 requests and $0.15.
- Outputs go to `visual-exports/generated/full-set-a/`.

**What changed offline:**
- **Generator** (`gemini-image-provider.ts`, `run-dir.ts`):
  - Each named request file writes to its own folder, so one run never empties another's pictures.
  - A batch item may name a `reference`: a PNG inside `visual-exports/`, checked before anything is sent. It goes before the words, with one fixed sentence: match the style, not the pose or person.
  - Every attempt records its reference (path and checksum), the reply's token usage and its cost, in `attempts.jsonl`.
  - New fixed phrases: `person-pointing`, `person-seated-b` and `person-seated-c` (hair and clothing only), and an upright phone with its screen filling the front.
- **Tracer** (`vector-trace.ts`, `trace-drafts.spec.ts`):
  - **The problem:** a generated picture's greys fall between the asked ones. The pilot's holding figure is 90, 128, 151 and 211, so sorting pixels one by one into fixed greys speckled the hoodie and trousers.
  - **The fix:** the tracer now finds the picture's own greys first (`toneTable`), merges greys under 20 apart (grain), and maps each grey to a tone as a whole. A picture with nothing in the shade band keeps its darkest grey as shade and its lightest as lit.
  - **Also new:** a silhouette part (`outline`), and anchors found in the picture: `reach` (pointing and holding only) and `screen-tl` / `screen-br` (phone, laptop). Plus a 512 px copy of the original for the Lab.
- **Stage** (`objects.ts`, `vector-asset.ts`, `scenarios.ts`):
  - Someone not yet known, and the absent team member, are drawn as the prepared figure's silhouette, dashed.
  - The pointing pose stands where its hand meets the board.
  - Team members 2 and 4 use the seated variants once they exist.
  - The phone's screen content is laid into its found screen, and the parcel can be prepared.
  - The drawn objects stay the fallback for everything.
- **Lab** (`/lab/stage`):
  - "People and things" chooses Drawn or a set of prepared art.
  - Below the stage, each subject's candidates are shown side by side: the original, its trace, its silhouette and its anchors.
  - Where a subject has several candidates, you pick which one the stage shows.

**Checked on the pilot's real pictures,** not only on synthetic tests (`visual-exports/stage-review/pilot-anchors.png`):
- **Tracing:** the speckle is gone, and the traces follow the originals' tones. Files are 8–25 KB, where they were 5–65 KB.
- **Three tones only:** neighbouring greys can still share a tone.
- **`screen`:** fits the laptop's and the phone's screens. But the pilot phone is drawn at an angle, so its screen is narrow, and in the small "their phone" scenes the messages get squeezed. The upright phone in Run B is meant to fix this.
- **`reach`:** lands on the holding figure's hand. On standing and walking figures it would mark a hip or a swinging hand, so it isn't recorded there.
- **Silhouettes:** clean on all six. The open figure now matches the prepared people's style.

**Run A result (2026-12-01):**
- **Requests:** 3, and 3 pictures (the model replied in JPEG, re-encoded as PNG).
- **Usage per reply:** 120 input tokens, and 1,363 to 1,394 output tokens. 1,120 of those are listed as image, and no thinking count was reported.
- **Cost:** about $0.107 in all, $0.0356 to $0.0358 a request, with the unlisted output tokens counted at the text price. The log's own `costUsd` ($0.0338) left those tokens out; `costOf` now counts them.
- **The candidates** (Lab: "Full set, Run A"; `visual-exports/stage-review/run-a-*.png`):
  1. plain long-sleeved top, relaxed upright posture, the cleanest
  2. sleeveless, with a light patch on one knee (an artefact) and apparently bare feet
  3. jacket and shoes, with a slight forward stoop
- **Anchors and silhouettes:** `foot` is right on all three, and the silhouettes are clean.
- **One trace limit:** candidate 1's two darkest greys (76 and 92) merge into the shade, so its trousers trace darker than the original.

**Reference picked (2026-12-01):**
- **The pick:** Run A candidate 1 (`full-set-a/stage.person-standing.light.png`, sha256 `720b02c1d5a64a81…`), picked by the project owner.
- **What it authorizes:** using that picture as a style input to the next proposed batch. It isn't approved art.

**Run B** (`web/tools/visual-generate/full-set-b.json`; **approved 2026-12-01 as proposed**, to be run by the project owner):
- **Requests:** 9 subjects × 3 = 27.
- **Reference:** sent with the six people only, not with the phone, laptop or parcel.
- **Caps:** 27 requests and $1.20. Estimated about $1.00.
- **Checked offline:** the file parses and the reference is read and checked, then the run stops at the missing key. Nothing was sent or logged.

**Run B result (2026-12-01):**
- **It was run twice,** 3 minutes apart: 54 requests, against the 27 approved.
  - Each run cost about $1.00, so about $2.00 in all.
  - The full set's total is about $2.11 (Run A $0.107), against the $1.60 budget.
  - The second run emptied the run folder before writing, so the first run's 27 pictures were deleted. Only the second run's are kept.
  - The caps applied within each run, but nothing stopped the same file being run again.
- **Fixed** (`generate-drafts.spec.ts`, `run-dir.ts`):
  - A live request file is now used once. Run again, it's refused before anything is sent, and a new run needs a new file and its own approval.
  - Pictures already in a run's folder are moved aside into `earlier-<time>/`, never deleted.
- **Usage per reply:**
  - With the reference picture: 1,285 to 1,300 input tokens. So the reference costs about 1,170 tokens, about $0.0018.
  - Without it: 115 to 127.
  - No thinking tokens were reported.
- **The pictures** (`visual-exports/stage-review/run-b-*.png`, `full-set/candidates-*.png`; Lab: "Full set: Run A and Run B"):
  - **People:** one consistent cast from the reference: same build and posture, side view, faceless. The seated variants differ by hair and clothing as asked (short hair; curly hair and a jumper; hair tied back and a shirt), so the team is no longer clones.
  - **Pointing:** all 3 have the arm raised forward. `reach` lands on the hand, and on the stage the hand meets the board's edge. Candidate 1's arm is the most level.
  - **Holding:** `reach` lands on the phone in the hand in all 3.
  - **Phone:** all 3 are upright and front-on, and `screen` is right on each. The messages now fill the screen in every phone scene, not squeezed as with the angled pilot phone.
  - **Laptop:**
    - Candidate 2 is good.
    - Candidate 1's screen is mid grey, so no screen is found. Not used: the stage lays nothing on a laptop.
    - Candidate 3 is drawn from the side, against the prompt, and its found screen is wrong. It's unusable, though its geometry passes every validation.
  - **Parcel:** three-quarter views. Candidate 1's tape forms an odd H.
  - **Seated candidate c-3:** a chair leg runs through the near leg (in the original too).
  - **Dark theme:** works, but the laptop and parcel are low in contrast.
- **Every candidate of every subject** keeps every scene valid, with no spacing warnings (`stage.spec.ts`). That proves the geometry, not the look, so each candidate was also looked at on the stage.

**Adopted (2026-12-01):**
- **The picks:**

| Subject | Pick |
|---|---|
| standing | 1 (Run A) |
| seated | 2 |
| seated-b | 1 |
| seated-c | 2 |
| walking | 3 |
| holding | 1 |
| pointing | 1 |
| phone | 2 |
| laptop | 2 |
| parcel | 2 |

- **Where they live:** the engine, `shared/visual/representation/artwork/`, reached as the `artwork` namespace.
  - The format and placement moved there from the Lab, and the authoring tools now import the format from there.
  - Each asset is named by its form: `figure-standing`, `figure-seated` (and `-b`, `-c`), `figure-walking`, `figure-holding`, `figure-reaching`, `handheld`, `laptop`, `box`. The engine's domain-word audit forbids naming them for what a scene means by them.
- **Each asset:** `status: approved`, with a review record (`by: project owner`, `on: 2026-12-01`, which candidate of which run) and its provenance (provider, model, brief, seed, reference).
- **The terms-of-use field is now `rights`.** `licence` is a study corpus word, so the audit refuses it in engine code; the asset manifest keeps its own `licence`.
- **Checks:** `artworkProblems` lists anything an asset still lacks, and `artwork.spec.ts` checks the library.
- **In the Lab:** the stage's "Approved artwork" set uses this library. The drafts stay in the Lab for the record.

**Contrast (2026-12-01), measured on screen against the possible frame:**
- **Before:** prepared objects in the surface role reached 1.1–1.5:1 in dark and 1.0–1.9:1 in light. Only their edges showed.
- **Fix:** they're now drawn in the people's role (context), and reach 3.9–8.5:1 in both themes. Only the small lit highlight is 2.7:1, in light.
- **Guard:** `styling.spec.ts` now requires the context body tones (base and shade) to meet 3:1 on the ground and on the far and mid planes, in every theme and scheme.

**Artwork extras, and a derived figure (2026-12-01, Milestone B):**
- **Extras:** the engine's library now records what each asset brings besides itself (`ART_BRINGS`: a bag, a handheld, a seat). A scene generated from meaning uses an asset only when its statements support it.
- **The derived figure** (`web/src/app/pages/lab/stage/prepared/derived/figure-walking-free.vector.json`, status draft): made offline from the approved walking figure by removing the bag and the hand holding it, with the silhouette traced again. It's used, in the Lab only, where nobody carries a bag. Without the hand the arm ends at the sleeve. **It's yours to approve or reject.**

## 8. What isn't done yet
- **The next milestone is built:** scenes generated from meaning (`docs/visual-semantic-scenes.md`). The free-text path follows, with its own approval.
- **Props:** a board, the calendar and the desk stay drawn, because their content is composed.
- **The asset manifest:** the app's raster/SVG manifest (`web/public/visuals/`) isn't used for vector assets. Their review records live in each asset file instead.
