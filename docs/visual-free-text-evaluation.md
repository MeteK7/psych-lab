# Free text to generated scenes: evaluation (Milestone B, offline, 2026-12-01)

> TRACK-A: AI-generated, development only, not validated.
>
> **Status:** the whole pipeline runs offline in the Visual Lab (`/lab/stage`, situations "D0… ·", "Evaluation · …", and "Your own synthetic text").
> - No live Gemini request was made.
> - CS3 is unchanged and the S12 contract is unchanged.
> - Every interpretation here was written by the assistant as an offline fixture, standing in for a model's replies.
> - Verdicts below are the assistant's own judgement of rendered scenes, not a human evaluation.

## 1. The pipeline
```
text → candidate account   (existing prompt; existing validator: categories computed by code, only lowered)
     → forms step (new)    (elements with the text's words, predicate forms, the text's own options, AI suggestions)
     → grounding (new)     (only removes: unnamed elements, forms that name what their statement doesn't say)
     → existing mapper     (S12 contract check, licensed patterns, holders; every gap with its reason)
     → meaning → generator → stage (one reading at a time; rise and fade; observed side unchanged)
```

**What is kept apart:**
- **Reported and implied:** drawn as what happened, on the left.
- **Inferred:** listed, never drawn.
- **Unknown:** listed as open.
- **The text's own options:** possible, drawn in the frame under "These are possibilities, not information".
- **AI suggestions:** never in the representation. Drawn in the frame only under "Suggested by the AI, not in the text: a possibility, not information", with "(AI suggestion)" in their caption and their provenance in the panel.
- **Contradiction:** inferred and possible are never treated as each other. A suggestion is a hypothesis the application offers, held as possible within its own reading. The interpretation's own inferences stay inferred.

## 2. Honest fallbacks
- **Statements not drawn** are listed under the stage, with the mapper's or the grounding's reason when they never reached the representation.
- **A thing with no picture** is a card named in the text's words ("heater", "garden gate"), never a pretend picture.
- **Something said that no rule can draw** gets a note in place: "No picture for this yet: what isn't drawn is listed under the stage". It never looks like an empty or open scene.
- **Prepared artwork brings what it brings** (the engine's `ART_BRINGS`: the walking figure a bag, the holding figure a handheld, the seated figures a seat). It's used only when the statements support it. Otherwise the drawn figure is used, or the derived bag-less walking figure (a draft for your review).
- **Who's who:** figures are named in the text's words when a scene has more than one person or group.

## 3. Checks
- **Specs:** `forms.spec.ts`, `free-text.spec.ts`, `semantic.spec.ts`, `forms-step.spec.ts`, the runner's tests and the ledger's tests. They cover, for all 12 implementation situations, with the drawn objects and with the approved and derived art:
  - valid scenes, no spacing warnings, the motion budget;
  - the observed side unchanged;
  - the AI note on AI readings only;
  - grounding drops nothing a fixture doesn't itself mark "no form fits";
  - schema conformance of every fixture reply;
  - the generator's code passing the engine's domain-word audit.
- **Fidelity, on the scenes' own record** (`semantic/fidelity.ts`):
  - what happened cites only reported or implied statements;
  - a reading cites only its own;
  - nothing inferred is cited;
  - every element cites something;
  - no prepared art brings an unsupported extra.

  All 12 pass. **Limit:** it checks what is cited, not whether the drawing conveys it. The generalization round found a figure citing a statement it didn't draw (fixed below), which the check couldn't see.
- **Suite:** 1,626 tests pass, in 101 files.

## 4. Implementation situations (D006–D017): verdicts on the rendered scenes
Sheets: `web/visual-exports/stage-review/free-text/after-fixes/`. Light and dark both render; no validation problems in either.

| Id | What happened (left) | Readings | Verdict |
|---|---|---|---|
| D006 voicemails | Mina, three voicemails sent, the landlord, an open "no answer" bubble; names shown | 3 AI: unopened voicemails waiting; two people apart; a pile of other jobs | **Good.** "Broken heater" and "cold flat" aren't drawn (listed): the pair layout has no room for features |
| D007 stand-up | Theo with a plain bubble (what he holds to be so), the shared folder card with last week's draft on it | 2 AI: Theo holding a newer version; "further behind" has no picture (note) | **Fair.** The contrast ("but") isn't drawn |
| D008 hand raised | *No picture* (note): raising a hand and moving on have no form | 2 AI: Priya and the lecturer far apart; questions kept for later | **Poor:** the key action can't be shown with the contract's predicates. An honest failure |
| D009 match | "called off → kick-off" in order; the pitch "looked fine"; the match outlined (absent) | 1 AI: three players absent (open) | **Weak, diagram-like.** Readable, not experiential |
| D010 Ali's options | *No picture* (note) | None but the open one | **Honest failure.** The contract can't attribute options to a person in the text (mapper gap), so Ali's own options aren't shown at all |
| D011 book club | the book club card, two people, the cake | 1 AI: the other three elsewhere | **Fair.** The three who didn't come are inferred, so correctly not drawn, but a reader may miss "two of five" |
| D012 dog, note | the door card with the note on it | 2 AI: another neighbour sends the note; a note waiting for them | **Fair.** Barking has no form; the dog isn't shown |
| D013 results | the clinic's website card, "processing" | 2 AI: a lab with a backlog; the website "not updated" | **Weak.** The due date has no form; Lena isn't shown |
| D014 drawing | Omar, the drawing, twelve viewers (six drawn and "twelve people"), an open "no comment" bubble | 2 AI: comments waiting; viewers apart from Omar | **Good.** The best case. The group on the left in the second reading is tight |
| D015 keys, desk | "desk was cleared → said goodbye" | 1 AI: the same order, as routine | **Weak.** The AI reading draws the same thing as what happened; Ines isn't shown |
| D016 ferry | three passengers apart from the ferry card | 1 AI: a timetable card, "changed" | **Fair.** "Left early" (shifts) isn't drawn; the ferry is only a card |
| D017 Kai | the dinner, outlined (absent) | 2 AI: a pile waiting for Kai; Kai apart from their friend | **Weak** on the left (Kai isn't in the statement drawn), **fair** on the right |

**Summary:**
- **What happened:** good in 2 of 12, fair in 4, weak in 4, honest failures in 2 (shown as "no picture", never invented).
- **AI readings:** most are distinct and labelled. One (D015) repeats what happened.
- **Fidelity:** no unsupported meaning was found in what is drawn.
- **Main weakness:** expressiveness. Events, states and attributions the contract has no form for (raising a hand, cancelling, a due date, being cold) stay undrawn, and when only features or events remain, the scenes become card diagrams.

## 5. Generalization: six unseen situations, rules frozen
- **Protocol:**
  - The rule files were frozen at 2026-12-01T17:42Z, by checksum:
    - `depict.ts` ac7662e2…
    - `forms.ts` 6f981687…
    - `from-text.ts` da993891…
    - `objects.ts` 37fd8cd3…
    - `fidelity.ts` 591a4679…
    - `stage.ts` 1b906ab0…
  - Then six new situations were written (`interpret/eval-fixtures.ts`, E001–E006), in domains the fixtures don't use, and run unchanged.
  - Sheets: `stage-review/free-text/frozen-eval/` (as frozen) and `after-fixes/`.
- **Results as frozen:**
  - **Valid scenes:** 5 of 6. **E003 failed:** an AI suggestion sending something from a person to themself made duplicate ids, so the scene was invalid.
  - **Fidelity:** no citation issues found by the check.
  - **Meaningful observed side:**
    - E002 (teacher, email, parents): good;
    - E003 (garden gate, box): fair;
    - E005 (order page "delivered"): weak;
    - E001 (sink, leak), E004 (three absent outlines only), E006 (camera "froze"): weak.
  - **Readings:** 6 of 11 conveyed their caption reasonably. E002's "good news" repeated what happened; E001's "forgot" (plumber apart from the sink) didn't.
- **Defects the round exposed:**
  1. A relation with the same element at both ends made an invalid scene.
  2. A group of two was spread across the whole box, reading as two people apart (E002).
  3. A figure no rule placed cited the first statement mentioning it, so it counted as drawn when it wasn't (E006's colleagues). The fidelity check couldn't see this.
  4. Grounding's "mentions" test was too strict ("a note with the box" didn't mention "box of tomato seedlings").
- **Fixed after the round** (the frozen results above stand):
  - same-element relations aren't drawn as pairs;
  - small groups are close and centred;
  - an unplaced figure cites only its context, so its statements stay "not drawn";
  - "mentions" accepts a content word of the quote.

  Fixing (4) caused a regression ("Omar's" no longer matched "Omar"). It was found in the browser, fixed, and is now guarded by a test that grounding drops nothing from the 12 fixtures except what they mark "no form fits".
- **What it shows:** the frozen pipeline was robust structurally (no crash, labels kept, nothing invented), and its fidelity checks held. Its visual meaning on unseen inputs is uneven: it does well on exchanges between people, absences, groups and things in places; it is weak on events, states and attributions. Expressiveness is limited mostly by which predicates the contract has and the generator draws, not by the artwork.

## 6. What is not done, and what is weak
- **Not yet live.** These are fixtures, not a model's replies. How a real model fills the forms step (grounding refusals, gaps, suggestion quality) is the open question the live run answers.
- **Expressiveness:**
  - features (cold, broken) are drawn only when there is room;
  - events (cancelling, raising a hand) need predicates the contract doesn't have, which needs your decision on the contract;
  - people's own options (D010) can't be attributed, also a contract decision.
- **Look:**
  - card stand-ins and the event line read as diagrams;
  - people are one figure style, named but otherwise alike;
  - the derived walking figure has no hand (a draft, awaiting your review).
- **Fidelity checking** sees citations, not depiction. The visual review stays necessary.

## 7. The live experiment, for your separate approval (nothing sent yet)
- **Model:** `gemini-3.8-flash`, one of the adapter's checked models.
  - **Price checked live on 2026-12-01:** $0.75 per million input tokens and $3.75 per million output tokens (thinking included) through 31 December 2026, then $1.50 and $7.50.
  - **Why this one:** earlier rounds showed `gemini-3.5-flash-lite` ($0.30 / $2.50) following the rules less consistently.
- **Inputs:** the 12 development-set texts D006–D017, as written in `dev-set/texts.md`. Optionally the 6 evaluation texts E001–E006 too, which would first be added to the development set as D018–D023 with your approval.
  - Each text gets two requests: the existing candidate prompt (with the annotation guide), and the new forms prompt (`interpret/forms-step.ts`).
  - No exercise text, personal data, Track B, held-out or other protected text.
- **Requests:** 24 (12 texts), or 36 (18 texts). Cap: 26 or 40.
- **Cost:** the runner reserves about $0.035 per request (about 6,700 input tokens and up to 8,000 output tokens at the current price). So about $0.85 (24) or $1.30 (36) reserved; actual cost is likely lower.
  - **Proposed ceiling:** $2 (24 requests) or $3 (36).
  - **Enforcement:** across every run by the approval ledger (`docs/paid-requests/`). An approval is recorded only once you give it, in your words.
- **What it would show:** the same pipeline on a real model's replies, saved as run records (with `history/` for anything replaced). They're loaded into the Lab with the entry form ("Run record"), next to the fixtures, and reported as model–assistant differences, not accuracy.
- **Run command, once approved:**
  ```
  node --import ./scripts/interpret/register.mjs scripts/interpret/run.mts --model gemini-3.8-flash --stages forms --round live-b1 --limit 26 --rpm 5 --approval <id> --only D006,…,D017
  ```
