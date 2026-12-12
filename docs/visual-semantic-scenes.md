# Scenes generated from meaning (Visual Lab, 2026-12-01)

> **Status:** demonstrated in the Visual Lab (`/lab/stage`, situations marked "generated from meaning"). Not in any exercise; CS3 is unchanged. No model request was made for this milestone.

## What it is
A situation is given as **meaning only**, in the engine's own contract (S12 `Representation`). Elements, and statements held as reported, implied, possible, inferred or unknown, plus two things beside it:
- **How each element looks:** an open word (`figure`, `handheld`, `desk`, `board`, `box`, …).
- **Each possible reading's own statements:** what would be so if that reading were the explanation, all held as `possible`.

The generator (`web/src/app/pages/lab/stage/semantic/depict.ts`) draws the stage's scenes from that alone:
- **What happened:** the reported and implied statements, nothing else.
- **Each reading:** its possible statements, one scene per reading.
- **Never drawn:** an inferred statement, a denied one, or a predicate only interpreters propose (`late`, `notices` …).
- **Drawn open:** a reading with nothing said, or a presence that's absent, as a dashed silhouette.
- **Unfamiliar looks:** a plain stand-in, never a failure.

Poses, places and arrangements come from the predicates, not from the situation. Who holds what, who sits where, who moves, what joins what, what comes after what, and what exceeds what each decide a pose or a layout. Prepared artwork is used where it's approved (the `artwork` library in the engine), procedural shapes otherwise. The stage composes the result as before: what happened stays solid on the left; one reading at a time sits in the possible frame and rises in when looked at; the marks and the ring follow.

Under the stage, the Lab shows the meaning the scenes come from, keeping things apart:
- what happened, with each statement marked drawn or not drawn;
- what is left open;
- what is never drawn;
- the reading being looked at, with its statements;
- how each element looks, with any stand-in marked.

## The situations (`semantic/meanings.ts`)
1. **CS3, the unanswered message.** What happened is the representation study's own case P3, reused unchanged. The five reviewed readings, plus one left open, get their own statements.
2. **A release that slipped** (project planning).
3. **A parcel that hasn't arrived.** Written only as meaning and never hand-composed, to see the rules meet a situation they weren't shaped on. One of its looks, a door, has no picture, so it gets the stand-in.

## What is checked (`semantic/semantic.spec.ts`)
- **The contract:** what happened, and each reading with it, is a well-formed representation (`representationProblems`). A reading holds nothing as established.
- **Scene quality:** every reading is a valid scene with no spacing warnings, and looking at the next is one change within the motion budget. This holds with the drawn objects and with the approved artwork.
- **Coverage:** every statement given is drawn and cited, and every drawn element cites only its own statements.
- **Distinctness:** no two readings of a situation draw the same things.
- **Stability:** what happened is the same whichever reading is looked at.
- **Never drawn:** an inferred statement changes nothing.
- **Open readings:** a reading with nothing said is one dashed silhouette.
- **Fallback:** an unfamiliar look gets a stand-in.
- **Domain-neutral:** the generator passes the engine's domain-word audit (rule 12d's), so it can move into the engine once its output has been judged.

The coverage check found four real gaps while it was being written, all fixed:
- a reading reused a statement id the situation already had;
- CS3's implied "you are waiting for a reply" wasn't drawn;
- a statement placing something on a put-aside screen wasn't cited;
- an absent person's membership wasn't cited.

## What it shows, and its limits
- **Like the hand-made scenes:** the generated CS3 and release scenes match them closely, and the parcel scenes are just as readable. So the hand-placed scenes were one case of a general rule set, not one-off drawings.
- **The rules are few and shaped by these situations.** A situation needing a predicate they don't draw shows it as "not drawn" in the Lab's meaning panel; nothing is invented to fill the gap.
- **Artwork brings what it carries.** The walking figure carries a bag, so in the parcel's "lost" reading the courier walks off with a bag, which muddies the meaning.
- **Fixed layout:** zones and sizes are fixed for the stage's possible frame (400 × 268), not yet a general layout solver.
- **Words are content keys** for now. The free-text path (Milestone B: Gemini interpreting a person's words into this meaning) comes next and needs its own approval before any live call. The study's mapping code (`lab/interpret/map.ts`) already turns an interpreted account into this contract.

## Milestone B: from free text (2026-12-01)
- **The meaning comes from interpretation:** a text's interpretation (candidate account → validator → forms step → grounding → the existing mapper) becomes the meaning, via `semantic/from-text.ts`.
- **Readings carry an origin:** content, the text, or an AI suggestion. AI suggestions are drawn only under their own note.
- **New general rules:**
  - sending, receiving and no answer between people, groups of any size (six drawn, then the text's own count), absences within a group;
  - apart, holding a thing, what waits for someone, one event before another, a thing and its feature;
  - things with no picture as cards named in the text's words;
  - a "no picture for this yet" note where something is said but nothing of it can be drawn.
- **Layout:** rules claim zones of the box, so they never overlap. What finds no room is listed as not drawn.
- **Artwork extras:** prepared figures bring only what the statements support (the engine's `ART_BRINGS`).
- **Evaluation and results:** `docs/visual-free-text-evaluation.md`.

## Engine Stage 2: reuse outside psychology (2026-12-10)
The composer CS3's picture comes from (`scenes/in-place.ts`) now also draws situations from outside psychology, in the Lab only: `/lab/reuse`. The release scenario's meaning is unchanged. **You accepted the release pictures on 2026-12-10** (`engine-stage-2/release.png`). That closes Stage 2: reuse is shown on the release scenario, and not yet on a new one (`engine-stage-2/held-out.png`). It approves no screenshot baselines, and changes nothing in CS3.

- **Before:** the composer drew nothing of the release scenario, neither what happened nor any of its four named explanations.
- **What was added, all general:**
  - something moved along in time;
  - more room around an event with no one in it;
  - an explanation about nothing in the event, drawn as a small scene of its own in a dashed frame beside it (`scenes/own-scene.ts`), with rules for joining, being absent, one thing after another, being at a place, and running past;
  - what no rule draws is shown by name, or left out, and always reported (`notDrawn`).
- **The release scenario:** every statement drawn. It gives no next steps, so its third phase looks like its last.
- **The held-out situation** (gardening, written before the rules): of ten statements, the rules drew four and reported six as gaps. No rule was added for it.
- **CS3:** all 90 of its pictures are identical as scene data, before and after. That check is now permanent (`scenes/cs3/scene-data.spec.ts`).
- **How a possibility is drawn:** in CS3 each possible thing is dashed. Here the frame is dashed and what's in it is drawn plainly, because whole scenes in dots were too faint to read.

## Engine reuse, second test: the owner's own situations (2026-12-10)
Three everyday situations in the owner's own words, Lab only (`/lab/reuse`). Rules and pictures were made with two of them (the bicycle, the ice). The third (the sink) was given as meaning first, kept apart, and drawn once with the rules frozen.

- **Not blind:** all three were sent together, so the sink's wording was known when the rules were written. No rule or picture was added for it.
- **What was added:** things arranged by what is said of them (`scenes/arrange.ts`), and nine pictures of everyday things (`scenes/pictures.ts`), kept as points so that how a thing is (lying, slipped) moves its picture rather than needing a second one.
- **The bicycle and the ice:** every statement drawn.
- **The sink: failed.** Six of eight statements drawn (the bar was three quarters), but what happened is three name cards, and the bar was a picture. Its last explanation also overlaps itself: a label under its own lines, a card over its frame's edge. These faults are pinned in `reuse.spec.ts`, not fixed.
- **What that shows:** the arrangement carries over to a new situation; the pictures don't. Each new object needs one.
- **CS3 and the release scenario:** identical as scene data, before and after.
- **Pictures:** `engine-reuse-2/`.

## Icon libraries compared (2026-12-10)
A trial source of pictures for the Lab, not an architecture. The owner deferred a reusable visual vocabulary of our own. The owner approved downloading Material Design Icons the same day.

Coverage was counted by name, from each project's own file list, so it is an upper estimate. *Everyday* is a list of 78 household, travel, animal and weather words, written before looking. *Basic English* is the 200 "picturable" words of Ogden's list, with exact names or close synonyms.

| Library | Licence | Everyday (78) | Basic English (200) | In a scene |
|---|---|---|---|---|
| **Material Design Icons** (Pictogrammers, 7.4.47) | Apache 2.0 | 77 | 98 | Solid, mostly upright silhouettes: they take CS3's fill and outline at any size |
| Tabler (outline) | MIT | 66 | 88 | Lines only, whose weight can be set to CS3's; nothing filled |
| Phosphor | MIT | 63 | 85 | Closest in style (line and tint), but its lines grow thick when large |
| Lucide | ISC | 62 | 78 | As Tabler |
| Fluent Emoji | MIT | 61 | 85 | Many-coloured emoji, to be recoloured |
| Game Icons | CC BY 3.0 | 51 | 90 | Ornate and tilted; credit needed |
| Pinhead | CC0 | 44 | 60 | Map pins, very small |

OpenMoji was left out for its share-alike licence (CC BY-SA 4.0).

- **Recommended:** Material Design Icons. Its brand logos are excluded (deprecated by the project over rights). Its last release was in December 2023.
- **Gaps:** no windowsill or kickstand in any. *Corrected after the download:* by its search words, Material Design Icons does have a sink (`countertop`) and a puddle (`liquid-spot`), which the count by name missed.
- **No library says** how big a thing is, what stands on it or what goes in it. Composition has to come from the statements (what holds something is larger than what it holds), not from a table of things.

## The icon trial (2026-12-10)
Lab only (`/lab/reuse`), built with the plant and the sink. **The rules were frozen on 2026-12-10, and tested on 2026-12-11 with a situation of the owner's that hadn't been seen (below).**

- **Where icons come from:** one replaceable source (`PictureSource`, `scenes/pictures.ts`); only what draws inside `withPictures` has any, so CS3 has none. The icons used are in `pages/lab/reuse/icons/` with their licence, written by `tools/lab-icons/make-icons.mjs`. The package isn't a dependency.
- **What makes them a scene**, all from what is said: a place is drawn large and quiet behind the things in it, or, with no picture, as the ground they stand on; the thing asked about stands out; what flows is drawn on its way; what is held is in the hand; what is absent is its outline; how a thing is (drooped) moves its picture.
- **By eye, per icon:** which icon a word gets when its name doesn't settle it, and whether it is seen from above. A name isn't a meaning: "connection" found a network symbol, and was refused.
- **Result so far** (both were built with, so no test): the sink, every statement drawn, where it was six of eight and name cards; the plant, nine of ten.
- **Weak:** roots outgrowing a pot (a bar that says little), the sun (on the ground), the place left empty by an absent neighbour.
- **Stress test:** 400 random situations, mostly nonsense: no crash; some overlaps and repeated ids remain, mainly where statements contradict each other.
- **Frozen** (SHA-256, first 12): `in-place.ts` 82434dd78ca5, `own-scene.ts` 6bd1b158ae70, `arrange.ts` b2b64dd9681e, `pictures.ts` 0e5c1762d4b3, `objects.ts` 02c9179ffbfb, `icons.ts` c79bacc2d3b5, `make-icons.mjs` 4dd8c3fffc7a. Icons for the new situation's words may still be added; rules may not.
- **CS3 and the release scenario:** identical as scene data.
- **Pictures:** `engine-icons/`.

### The test: the clock (2026-12-11)
> I looked at the clock in my kitchen twice, an hour apart, and it still showed 3:20. Maybe its battery had run out, its hands were stuck, or its internal mechanism had broken.

Its meaning was written and locked before any icon was chosen, then drawn once with the rules frozen (`engine-icons/clock.png`).

- **The owner's verdict (2026-12-11): it fails.** The states and the passing hour are mostly words. The wider limits are object states, and change or its absence over time, not icons alone.
- **By the bar set:** met, but for that. What happened is a picture, and eight of nine statements are drawn (bar: three quarters). Not drawn: the hour between the two looks.
- **The bar was too easy.** It counts a word beside a picture as drawn. Four of the eight are words alone: "still 3:20", "run out", "stuck", "broken". Counting only what is pictured, four of nine.
- **What that means:** the engine shows which thing and which part, but not what is wrong with it, which is what each explanation says. The three look alike.
- **Icons:** the clock's shows three o'clock, the nearest there is to 3:20; none for hands or a kitchen.

## Hybrid assets (2026-12-11)
A proof of concept, Lab only (`/lab/states`, code in `pages/lab/states/`), accepted by the owner. Nothing in the engine or CS3 changed. **Evaluated on four situations of the owner's that hadn't been seen: the owner's verdict is that it fails (2026-12-12). The evaluation is closed and engine implementation is paused; the hybrid architecture is not rejected.** The code, assets, frozen rules and results are kept as they are, and nothing is retuned against the four situations.

- **A thing describes itself** (`catalogue.ts`): its parts, how each moves, how it shows a value. Two are described: the clock's hands and the kickstand. Everything else is an icon or drawing as it is.
- **A situation says how a thing is** (`Situation.how`): each of its words as how full, whole or apart, turned, where a part is, held or moving, or a picture of its own.
- **The rules** (`shape.ts`, `asset.ts`, `compose.ts`) draw it on any outline, then hand the engine's composer the finished picture. They name no thing and no situation (tested).
- **Moments:** what happened at two times, side by side, or one at a time with a control. In between, what isn't known is only an outline.
- **The words-hidden test** (`/lab/states-test`): each statement about how something is, or when, beside a picture of its opposite, with no words. Two that look the same count as wrong. With the four situations built with, today's engine can't tell five of nine apart; icons alone two; with things described, none. That is no proof: the rules were built with them.
- **Unproven even here:** how full (only the battery), held or moving (only the clock's hands); and turned, gone, and a picture of its own, which none of the four uses. Parts, whole or apart, and moments are each used by two or more.
- **Limits:** moments only where no people are in what happened; "stuck" is a crossed-out arrow, a convention; a part needs describing by hand.
- **Stress test:** 1,600 random scenes: no crash, nothing out of frame, no repeated ids; a word too close to a shape in about one in sixteen.
- **Frozen** (SHA-256, first 12): `shape.ts` 6897b833dbe7, `asset.ts` 4f38cf36d2c6, `compose.ts` 363b9478f49d, the two pages 280d381f9eb9 and 6d065718b58a; the engine's as in the icon trial. After this, only `unseen.ts`, `catalogue.ts`, the icons and spec expectations may change.
- **To pass:** 80% right, at least three of the four events clear to the owner, no rule changed, CS3 unchanged.
- **Pictures:** `engine-states/` (`clock-before-after.png`: today's engine on the left).

### The test: the owner's four unseen situations (2026-12-11)
The owner sent four situations: a glass of water almost full in the morning and nearly empty in the evening; a damp towel by an open window that was still damp hours later; an umbrella with a bent rib and a canopy sagging on one side; and a gap in a row of books. They were written as meanings in `unseen.ts`, with each word for how a thing is given one way of being, once, before anything was drawn. The rule files are unchanged: all 12 hashes match before and after.

- **Added after the freeze:** icons for the glass, an open and a closed window, humidity, the umbrella, a weight and a book (`words.json`); two hand descriptions in `catalogue.ts`: a towel, which has no icon, and an umbrella with one canopy side and its rib able to drop.
- **Looks the same as its opposite, with words hidden** (12 statements): today's engine 6, icons only 2 (the towel staying damp, and the bent rib), with things described 0. Differing isn't the same as being understood: the owner's test decides that.
- **The owner's results** (2026-12-12):
  - **Words-hidden test:** with things described, 8 of 12 right (67%); icons only, 5 of 12 right (42%). **The 80% criterion failed.**
  - **Event clarity:** only **one of four** clear; at least three were needed. **Failed.**
    - *Glass:* clear. The two moments and the change in water level are recognisable.
    - *Towel:* not clear. Its damp condition isn't convincingly depicted, and it changes apparent size.
    - *Umbrella:* partially clear, not acceptable as a whole. The sagging canopy is recognisable; the bent rib is unclear.
    - *Books:* not clear. The missing book's position is wrong, which changes the meaning of the observation.
  - **No rule changed** (the 12 hashes match) and **CS3 is unchanged.**
  - **Verdict:** the experiment fails. The owner considers the results informative: they show improvement in representing states and time, and expose limits in semantic fidelity, composition, spatial consistency and asset capabilities.
  - Pictures that differ from their opposite (0 of 12 above) are not shown by this to be understood: that count measures difference, not meaning.
- **Faults seen, before the owner's verdict** (kept as written then):
  - *Composition:* when the book is gone, its outline is drawn at the left end of the row, not in the middle; a part of a thing in what happened leaves an empty magnifier beside the umbrella; the towel is drawn smaller in the second moment than in the first; drinking is drawn as water falling past the person; spilling and leaking from the glass aren't drawn at all.
  - *Meaning:* a small crack can only be drawn as the glass in two pieces; damp is drawn as a towel half full of water; "bent" turns the whole side of the umbrella rather than kinking the rib; crushing is a weight over the umbrella; closing it wrongly is someone holding it open; expecting the towel to dry, and "behind the shelf", have no picture.
  - *Assets:* nothing for humid air (a card with its name); the open-window icon looks like a door; a book is drawn from the front, not as a spine in a row.
- **Today's engine**, for comparison: the glass is drawn once, as almost full; the missing book is still on the shelf.
- **Pictures:** `engine-states/unseen/` (`<situation>-<today|icons|described>.png`).

### Closed: what generalises (2026-12-12)
Failures are listed by cause, each once, without retuning; those the owner named are marked ★.

- **Missing assets** (no picture fits):
  - Humid air (a card with its name), a towel (hand-described as a plain cloth), a book as a spine in a row.
  - State pairs: the open and closed window icons ★ weren't designed as a pair; they differ in detail, not in what makes a window open, and the open one looks like a door.
- **Semantic representation** (no way of being, or only by a stretch):
  - Small damage: only "apart" exists, so a crack ★ becomes two pieces.
  - Wetness: "damp" ★ is forced into "how full"; nothing for moisture, drying or humidity.
  - Bending: a part can only turn about a point, so the rib ★ can't kink.
  - Expectation: "stayed the same when a change was expected" can be said only as "the same".
  - Places and actions: no "near" or "behind"; drinking, closing and crushing reduce to holding, touching and being above.
- **Composition and spatial consistency** (how a scene is put together: in the frozen `compose.ts` and the engine's `arrange`):
  - A thing that is gone is drawn out of its place in a row ★ (the gap at the end, not in the middle), which changes the meaning.
  - A thing changes size between moments ★ (the towel), which can read as a change.
  - A part of a thing in what happened leaves an empty magnifier (the umbrella).
  - What leaves a thing onto what it stands on isn't drawn (spilling, leaking); what flows to a person ends past them (drinking).
  - What a thing stands on is drawn again in each moment (the desk twice).
- **Visual readability** (drawn as meant, still hard to read): thin differences in how full; a glass on its side reads as a box and a book as a blob; conventions such as a crossed-out arrow or a dotted outline must be learnt; without words, a card is an empty box.

**Retrospective.**
- *Demonstrated:* that states and time can be drawn without changing the engine (each thing's picture as it is, served through `PictureSource`); two moments on a timeline (the glass was clear); how full; a part dropping about a pivot, with an outline of where it should be (the sagging canopy was recognisable); something gone as its outline; and the words-hidden pair test as a way to measure what a picture alone says.
- *Failed:* 67% against 80%, and one clear event of four. Most failures came from meaning and composition, not from missing pictures alone.
- *Worth investigating in a separately authorised milestone:*
  - Composition invariants for moments: a thing keeps its place and its size across moments, including when it's gone.
  - Absorbing a part of a thing in what happened into the thing's own picture.
  - Ways of being for deforming a part (bending) and for surface states (cracks, wetness).
  - Assets designed as state pairs, rather than separate icons.
  - Keeping the words-hidden test and the unseen-situation protocol as the gate, with a fresh set of situations.
