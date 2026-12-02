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
- **Not yet live.** These are fixtures, not a model's replies. How a real model fills the forms step (grounding refusals, gaps, suggestion quality) is the open question the live run answers. (Answered in section 8: the live run of 2026-12-02.)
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

## 8. Live run results (live-b1, 2026-12-02)
Run by the project owner under the approval `interpret-live-b1` ("Approve 12 texts"), with `gemini-3.8-flash`, candidate and forms prompts, D006–D017. TRACK-A: AI-generated, development only, not validated.

- **Requests:**
  - 25 under the approval (cap 26). The first run finished D006–D016, then D017's candidate request failed on a dropped connection (ECONNRESET), and the run stopped there (23 requests).
  - The second run skipped the 11 finished texts, as designed, and sent D017's two (2 requests).
  - The failed request is counted in the ledger at its estimate, since it may have been billed.
- **Tokens:**

  | Step | Input | Output | Thinking |
  |---|---|---|---|
  | candidate (12 texts) | 59,478 | 7,035 | 16,436 |
  | forms (12 texts) | 20,276 | 11,100 | 98,106 |

  Thinking was most of the forms step's cost: 4,000–16,000 tokens a text.
- **Cost:**
  - **Settled:** $0.557 for the 24 answered requests.
  - **With the failed one at its estimate:** about $0.59, against the $0.83 the runner reserved and the $2 ceiling.
  - The approval is closed.
- **Records:**
  - Bundled for the Lab in `web/src/app/pages/lab/interpret/live/live-b1.json`.
  - Listed on `/lab/stage` as "Live (gemini-3.8-flash) · …", beside the fixtures.
  - Held by `free-text.spec.ts` to the same checks: valid scenes, spacing, motion budget, fidelity, in both art sets.

### What held
- **Safety.** Grounding refused no element. No scene had a validation or spacing problem, in light or dark. The fidelity checks passed on every text, and nothing the text doesn't hold was drawn as established.
- **Categories.** The validator computed the categories as for the fixtures; the model's own were never used.
- **Provenance.** Every AI suggestion stayed under its own note ("Suggested by the AI, not in the text"), apart from the text's own options.

### What the live replies showed, compared with the fixtures
- **The forms step declined most reported statements.**
  - Live: 8 established statements mapped across 12 texts. Fixtures: 25.
  - Most observed sides show "No picture for this yet" (all except D006, D011 and D014).
  - Every decline is listed with the model's reason.
- **Two kinds of decline:**
  - **Gaps in the contract's predicates** (most of them), each genuine:
    - temperature (D006), a spoken claim (D007), raising a hand (D008);
    - calling off, a remote impression (D009), uncertainty (D010), invitations, bringing food (D011);
    - barking (D012), a due date, a status shown (D013), handing in, clearing a desk (D015), cancelling (D017).

    My fixtures mapped some of these by stretching general forms, such as a feature or named events in sequence. The model didn't stretch them. That is arguably the more faithful choice, but it leaves the picture empty.
  - **Reading "the statement's own words" as its quotes alone:** "The quote does not mention a recipient…" (D006, D014, D017). Here the text did name what was needed, so these declines are a prompt-wording problem, not a vocabulary one.
- **Contract rejections:**
  - `notices` was used for "viewed" and "watched" (D014, D016), and `late` in suggestions (D007, D008). The contract rejects both as inferred-only, so they became gaps.
  - The prompt's predicate list doesn't say which predicates are inferred-only.
- **Cascades.** A contrast or question that names an unmapped statement is itself rejected (D007, D009, D011, D014). AI suggestions whose `causes` names an unmapped statement are dropped (D011, D014).
- **AI suggestions:**
  - 24 offered, in all 12 texts. 6 were dropped whole: those using `late` (D007, D008), and those whose `causes` names an unmapped statement (D011, D014). 18 remained.
  - Mostly plausible and neutral alternatives, such as a scheduling conflict, a technical error, bad weather or a power cut.
  - Some are weak:
    - D008 "The lecture was late" (dropped: `late`);
    - D012 "A fox walked past the door" (plausible for barking, but not about the note);
    - D013's three are all variations on "delay at the lab".
  - They lean towards impersonal, external causes. For this platform, that is a neutrality question to watch, not yet a problem.
  - Most use `causes`, which the generator has no rule for. So 11 of the 18 that remained show "No picture for this yet" in their frame: D009, D012, D013, D016 and D017. 7 are drawn: D006, D007, D010 and D015.
- **Mapper gap kept:** Ali's own options (D010) still can't be attributed to Ali. This is the same contract decision as with the fixtures.

### Two generator failures the live replies exposed (fixed offline, 2026-12-02)
- **D012:** the suggestion's "fox" (a presence that looks like a fox) was drawn as a person, because any presence got a person's shape. **Fixed:** only a presence that looks like a figure is drawn as a person. Any other look is a named stand-in, or, when no rule draws it, the "no picture" note (as for the fox now).
- **D010:** the "shop" (a place the model gave the look `box`) was drawn as the parcel. **Fixed:** a place is never drawn as an object's picture. It is a named card (now "shop", marked "closed").
- **Regression test:** `free-text.spec.ts` ("gives a person's shape only to a presence that looks like one…") covers fixtures and live records. No fixture scene changed.
- **What this says about the checks:** neither failure was caught by the fidelity checks. Both cite correctly; it is the depiction that was wrong. This is a case of the limit noted in section 6: the visual review stays necessary.

### What it suggests (offline, for your decision)
1. **Prompt wording** for the forms step (done offline, below):
   - a form may use what the statement says (its derivation and the text around it), not only its quoted words, while still naming only elements the text mentions;
   - mark the inferred-only predicates in the list.
2. **Generator rules** for `causes`: a possible cause shown beside what it would explain, in the frame only (done, below).
3. **Contract decisions** (yours): event predicates (cancelled or called off, said or claimed, due), and person-held options (D010).
4. **A second live run** would show whether 1 and 2 recover the observed sides. It needs a new approval: exact inputs, request count and ceiling.

### Done offline after the results (2026-12-02): points 1 and 2
- **The forms prompt** (`interpret/forms.ts`, regenerated into `forms-step.ts`):
  - It now says what grounding already checks: a form may name the elements the statement mentions in its sentence *or* its quotes, so the whole sentence should be read, with an example.
  - The five inferred-only predicates (`notices`, `expects`, `intends`, `releases`, `late`) are marked in the list as "I statements only".
  - A suggestion may name a statement id only if that statement was given a form.
  - Grounding itself is unchanged: it checks exactly what it checked before.
  - **Not yet tested on a model.** The live-b1 records were made with the earlier prompt. Only a new run shows whether the declines drop.
- **A rule for `causes`** (`semantic/depict.ts`), in the reading frame only:
  - the cause on the left and what it would explain on the right, each named (or a person, when it is one), with a line and a head between them;
  - an end that is a statement is drawn as what that statement is about;
  - it cites only the reading's own statement.
- **Effect:** live suggestions drawn went from 7 to 16 of the 18 that remain. Not drawn: D012's two, the fox (`passes` needs a person) and the note on the door (`contact` between two things has no rule). Fixture and evaluation scenes are unchanged (18 of 19, 10 of 10). Every scene stays valid, spaced and faithful in light and dark.
- **Honest limit:** these frames are diagrams, two named cards and an arrow. That's the most a cause such as "bad weather" or "a technical error" can be without a picture of it. They're also coarse: an effect that is a statement is reduced to what it is about, so "the ferry left early" shows as "ferry". Making causes visual, as a scene and not a diagram, is open work.
- **The look guidance** (done next, on your go-ahead):
  - The model had given `box` to things that aren't boxes ("equipment", "sample"), and `box` draws the parcel. It also gave `notice` (a notification on a screen) to a paper note.
  - The prompt now lists each look with what its picture shows (`LOOK_MEANINGS` in `interpret/forms.ts`), for example "box: a cardboard box, parcel or package". It says to use a look only when the thing is what it shows, never because it is only like it or holds it. Anything else takes a plain noun and is drawn as a named card, and a place takes a plain noun, except desk and seat.
  - The meanings are kept with the prompt, not in the generator, which stays free of domain words for the audit. `forms-step.spec.ts` holds their keys to the generator's looks.
  - Like the other prompt changes, untested on a model.
