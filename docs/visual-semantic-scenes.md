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
