# Temporal fail-closed: plan (2026-11-28)

> **TRACK-A: AI-generated, development only, not validated.**
>
> **Status:** plan only, not implemented. The engine, the study and Pass E are unchanged. The numbers below were measured on the current code by a temporary spec, now deleted, which replayed the dispatch's choice under each rule from the patterns' raw figures. Replaying the current rule reproduced every current outcome and the pinned probe counts exactly.
>
> The still rule (2026-11-28) is complete. This plan keeps its behaviour and its documented outcomes.

## What approving this plan authorizes

- **Item 1:** making the temporal check fail closed (§1). Every predicate is checked as a state unless it's on a short exemption list with reasons. Predicates that can be either are labelled "ambiguous, checked as a state".
- **Item 2:** a timeline figure that doesn't report counts as showing each statement from its first stated phase to the end (§2). This covers base patterns and compositions, with composition additions reporting what they draw (§2.4).
- **Tests:** the new tests in §3.3, plus updates to every spec, golden pin and probe count the change moves (§3.4). Each prediction is checked during implementation, and any difference stops the work and is reported.
- **The Lab handling Q1 needs,** if you answer yes. This is the only Lab change.
- **A README section** recording the outcome.

## What it does not authorize

- No central ending in the kinetic idiom. §2.5 explains why I recommend against it.
- No per-pattern temporal reports to bring back figures the default refuses even though they're drawn correctly (§2.3). That waits for your decision.
- No changes to Pass E's procedure, information sheet or sample sizes. No restoring or replacing figures (§5).
- No changes to case phases (U3, U4, U6), the contract, predicates or idioms. No changes to Track A, Track B, accounts, held-out texts or saved experiments.
- No model requests and no git operations.

## What waits

- **The Pass E decision** (§5), kept separate.
- **Per-pattern reports** for the figures refused although drawn correctly. The candidates are encounter (P1), cycle (E1, E2) and motion (U1).
- **The audit's remaining decisions:** the phases of U4 p3, p4, p5 and U6 s4 (U3 joins them, §2.3), U1's `contact`, and snapshot declarations for stills.

## Questions to answer at approval

**Q1. Refused corpus figures in the Lab.**
- **The problem:** items 1 and 2 refuse corpus figures (E1 and E2 in every idiom, P1 kinetic). Today `directions()` (figures.ts) assumes every corpus figure draws, and so do the study page and the match page's corpus sets ("One per case" uses `find(...)!`). Without a change, those pages throw.
- **My default:** `directions()` carries a corpus refusal the way `unseenDirections()` already does. The study page shows it in the existing refusal box. The match page's corpus sets leave refused figures out.
- **Why it needs your yes:** this changes what Pass E's corpus sets contain (§5.2), and you asked that Pass E's materials stay unchanged.
- **If you say no:** item 1 can't be implemented, because E1 and E2 already refuse under it. The plan would then stop before step 1.

**Q2. The exemption list and the ambiguous labels** (§1.2). None of the five exemptions changes any current figure or probe count (§1.4). Approve as listed?

**Q3. The additions report** (§2.4). It makes composition additions report what they draw: every phase, or for a kinetic possibility ring, the last phase. That catches additions drawn *before* their phase (U6 s4, U5 s6). It changes no figure or probe count beyond the timeline default's. Approve?

**Q4. A figure that declares no motion.** Today a `Dispatchable` without `motion` is unchecked. The fail-closed reading treats it as a still. Every engine and study figure declares motion, so this changes nothing measured; it only matters for an application's own figures. Approve?

---

## 1. Fail-closed temporal classification

### 1.1 The policy

- **Default:** every predicate is checked as a state. A figure may not show it in a phase the representation doesn't state for it.
- **Exemptions:** a predicate is exempt only if it can only describe a momentary event. Each exemption carries its reason in the code.
- **Ambiguous predicates** stay checked and carry the label "ambiguous, checked as a state". The refusal text names the label, so a reader sees why an event-like statement was refused.
- **No other categories.** There is no framework beyond the exemption list and the ambiguous labels.

**Newly checked: questions and possibility sets.** They weren't checked before. An open question limited to some phases ("nobody can say where it will run next", U3 e6, in *years-on*) may not be shown in other phases.

**Predicates proposed only by interpreters** (`notices`, `expects`, `intends`, `releases`, `late`) are never drawn, so they never reach the check. They stay on the default and need no entry.

### 1.2 The list

**Exempt (events, unchecked):**

| Predicate | Why it can only be a momentary event |
|---|---|
| `passes` | One presence goes past another (the contract names a mover). Once past, the passing is over; nothing it states holds afterwards. |
| `sends` | An act of sending. Where the item is afterwards is a separate statement (`receives`, `holds`). |
| `receives` | An act of getting an item. Having it afterwards is `holds`, which the contract keeps as the state. |
| `transforms` | A change from one form to another. The forms before and after are words in it, not statements; the change is the event. |
| `shifts` | Moving something in time. Its result (being later) is a separate statement (`behind`, or the interpreter-only `late`). |

**Ambiguous, checked as a state:**

| Predicate | Why it can be either |
|---|---|
| `flows` | A single passage ("rolls down a ramp") or a continuing flow ("the river flows to the sea") |
| `contact` | A moment of meeting ("hits a box") or a lasting touch ("pressed against the door") |
| `displaced` | The moving ("carrying sand") or the result of having been moved |
| `joins` | Merging ("joins the stream") or a configuration ("the vein joins the heart") |
| `reacts` | A reaction ("laughter"), or `kind: 'none'`, no reaction over a stretch of time |
| `causes` | A causing event ("the spark caused the fire") or a standing relation ("smoking causes illness") |

**Every other predicate is checked as a state.** That includes the 13 already checked, plus `cycles`, `precedes`, `exceeds`, `behind`, `contrasts`, `believes`, `question` and `alternatives`.

### 1.3 Its limits

- **Correctly drawn events can be refused.** Checking an ambiguous predicate as a state refuses some event depictions that are right by what's drawn:
  - a still cycle diagram showing a repeating cycle's flows together (E1, E2)
  - a trace of the way something has already gone (U1 kinetic's `flows`)

  That's the cost of failing closed where the representation can't say which kind it means. Fixing it would need a contract field, which is outside this plan.
- **Events are never checked.** An exempt event drawn *before* its phase passes unnoticed.
- **The check reads reports, not pixels.** It's only as good as the figure's report, or the default that stands in for one (§2).

### 1.4 What item 1 changes

**Accepted figures:** 6 move from drawn to refused, all stills.

| Figure | Pins removed | Why |
|---|---|---|
| E1 spatial, E1 field | `E1 spatial rules/finished`, `E1 field rules/finished` | Four `flows`, each held in one of four phases, shown together |
| E2 spatial, E2 field | `E2 spatial rules/finished`, `E2 field rules/finished` | `flows` s3 (rain) and s4 (back), shown in every phase |
| U3 spatial, U3 field | `U3 spatial unseen`, `U3 field unseen` | e1 `flows` and e2, e3 `displaced` held *now*; e6 `question` held *years-on* |

- **Golden pins:** 122 → 112.
- **Cases left with no drawn figure:** none. E1, E2 and U3 keep their kinetic figures under item 1 alone.
- **Probe** (shown / declared not shown / refused by declared need / failed): 551 / 274 / 4,590 / 0 → **463 / 228 / 4,724 / 0**. The 5,415 total is unchanged.

**Sensitivity:**
- Dropping any one of the five exemptions changes no figure. The only phase-scoped exempt statements (E2's `transforms`) sit in figures already refused for `flows`.
- Exempting all six ambiguous predicates instead would leave only U3 spatial and field refused (by its question), and would bring back U1 spatial.

## 2. The timeline default

### 2.1 The policy

- **The default:** in a representation with more than one phase, a timeline figure that doesn't report a statement counts as showing it from its first stated phase to the end. An unphased statement counts as shown in every phase, which never exceeds what's stated.
- **Reports override it.** A report in `shownIn` replaces the default for that statement.
- **Scope:** it covers every timeline pattern, base or composition, in every idiom (kinetic and the field idiom's moving figures alike).
- **Stills and viewpoint figures** keep the still rule: every phase.

**Limits:**
- **The default says nothing about drawing a statement *before* its phase.** Only a report catches that. The additions report (§2.4) gives one for additions, and base patterns would need their own.
- **A timeline whose steps aren't the representation's phases** (the field idiom's "what is known / what is open", P2's "sent / read / felt") is still judged by the phases. Today that only matters where every statement holds in every phase, so it changes nothing.

### 2.2 What item 2 refuses

| Figure | Pins | The statement the default sees persisting | Alone | With item 1 |
|---|---|---|---|---|
| P1 kinetic | `P1 kinetic rules`, `P1 kinetic finished` | s2 `exchange-absent` (pass) | refused | refused |
| E1 kinetic | `E1 kinetic rules`, `E1 kinetic finished` | s1, s3, s4 `flows` | — | refused |
| E2 kinetic | `E2 kinetic rules`, `E2 kinetic finished` | s3 `flows` (rain) | — | refused |
| U1 kinetic | `U1 kinetic unseen` | s2 `contact` (hit); with item 1, s1 `flows` (roll) too | refused | refused |
| U1 field | `U1 field unseen` | the same | refused | refused |
| U3 kinetic | `U3 kinetic unseen` | e1 `flows`, e2, e3 `displaced` (now) | — | refused |
| U4 kinetic | `U4 kinetic unseen` | p3 `located-in`, p4 `complete` (first) | refused | refused |
| U5 kinetic | `U5 kinetic unseen` | s1, s2 `located-in`, s4 `feels` (checkout) | refused | refused |
| U6 kinetic | `U6 kinetic unseen` | s1 `located-in` (rise) | refused | refused |
| U6 field | `U6 field unseen` | the same | refused | refused |
| U7 kinetic | `U7 kinetic unseen` | s3 `waiting` (now) | refused | refused |

**Item 2 alone,** keeping today's state list:
- 8 figures, 9 pins: 122 → 113.
- Cases left with no drawn figure: **U1, U4, U5, U6**.
- Probe: **345 / 213 / 4,857 / 0**.

**Items 1 and 2 together:**
- 18 figures, 24 pins: 122 → **98**. That's the 10 from §1.4 plus 14 here.
- Cases left with no drawn figure: **E1, E2, U1, U3, U4, U5, U6**.
- Still drawn: 33 of 57 accepted case-and-idiom pairs. Among the corpus cases, P1 loses one figure and keeps the other two; E1 and E2 lose all three.
- Probe: **209 / 150 / 5,056 / 0**. The total is unchanged and there are no failures.

The figures are refused, as you asked, even where they're pinned. The "finished" corpus pins use the same patterns, so they're refused with the "rules" ones; implementation confirms this.

### 2.3 The same refusals, judged by what's drawn

I sampled every timeline figure three times in each phase and read which elements are drawn.

| Figure | What it draws | Verdict |
|---|---|---|
| P1 kinetic | Nothing marks s2 in any phase: the absent greeting is drawn as nothing between the two forms | **Refused although drawn correctly.** The default can't know |
| E1 kinetic, E2 kinetic | The blood or water moves through each lane in turn. The places stay, because they're the circuit, and the route cites `cycles` | **Refused although drawn correctly** |
| U1 kinetic | The meeting ring appears only at *hit*, which is right. The trace of the roll stays, showing that it happened | **Refused although drawn correctly** for the contact. Under item 1 the trace persists a `flows` checked as a state, so it would stay refused even with an honest report |
| U1 field | The disturbance spreads from the meeting and stays through *slide* | **Unclear:** aftermath or continued contact (the audit's open question) |
| U3 kinetic | The river and its sand and stones keep flowing through *years-on* | **Real** against the representation, but its phases look too narrow: the text implies the river keeps flowing. It joins your phase decision with U4 |
| U4 kinetic | The warehouse base and its label, and the filled part, stay into *second* | **Real** against the representation; its phases look too narrow (the audit) |
| U5 kinetic | You, the checkout, the feeling ring and the wallet's place all stay into *now* | **Real** |
| U6 kinetic, U6 field | No element cites s1. The motion base draws the magma's way from the depths, and the magma moves along it through both phases | **Probably refused although drawn correctly** for s1. But the addition for s4 (the volcano and its dependence) is drawn from *rise*, before its phase. The additions report (§2.4) refuses that for a real reason |
| U7 kinetic | The held line and its boundary stay through *move* | **Real** |

**Taken together:**
- **Real errors:** U5 kinetic, U7 kinetic, U6 (through the additions report), plus U3 and U4 kinetic (real unless you widen their phases).
- **Refused although drawn correctly:** P1 kinetic, E1 kinetic, E2 kinetic, U1 kinetic, and probably U6's s1.
- **Unclear:** U1 field.

The second group comes back only through per-pattern reports, which wait for your decision.

### 2.4 Composition additions

**What's drawn:** additions draw at every moment of a timeline (`AddedDrawing.flat` runs on every `compose(at)`). The one exception is the kinetic possibility ring, which grows in during the last fifth of the timeline. So the default (first stated phase to the end) *under*-states them: they're drawn from the start.

**What the report does:** `drawComposition` reports each addition it shows:
- every phase, for most additions
- the last phase, for a kinetic possibility ring
- every phase, for the field idiom's headings

The base's own report is kept. This is one central change in compose.ts, not a per-pattern one, because the additions are engine code.

Measured, it changes no accepted outcome and no probe count beyond the timeline default's. It does make U6's refusal rest on a real error (s4 drawn before *escape*), and it would catch U5's s6 the same way.

### 2.5 The alternative assessed: ending a state centrally

The alternative: the kinetic idiom would hide a statement's marks after its last stated phase and report exactly that. I simulated it on the current figures, hiding every element whose statement citations have all ended.

| Figure | The default refusal (option A) | Central ending (option B) |
|---|---|---|
| U4 kinetic | Refused | Hides the warehouse base and label after *first*. The part's outline cites p3 and p4, so it stays, filled. **Still refused** |
| U5 kinetic | Refused | Hides you, your label, the checkout, the feeling ring, the wallet and its place in *now*, leaving the cashier alone with an open ring. **Drawn, but it now says you and the wallet are gone** |
| U6 kinetic | Refused | Hides nothing: no element cites s1, and s4 hasn't ended. **Drawn,** with the volcano still drawn before its phase |
| U7 kinetic | Refused | Hides the held line and boundary in *move*. **Drawn correctly:** the only case it fixes |
| E1 kinetic | Refused | Hides the lungs and the left side, which each cite two flows. The circuit breaks. **Still refused** |
| U3 kinetic | Refused | Hides the river, its sand and stones in *years-on*, leaving a question about a river that isn't there. **Still refused** (the hills cite e1) |

**Why it fails:** citations say what an element stands for, not what it depicts. A participant cites every statement it takes part in:
- the ball cites the roll and the contact
- each place cites the flows through it
- the added wallet cites the statement that placed it

So hiding by citation either removes things that should stay or keeps the relation's marks. A correct central ending would need each pattern to mark which elements depict a relation and which stand for its participants. That's a per-pattern change, which the alternative was meant to avoid.

**Recommendation:** implement the default refusal alone, with the additions report (Q3). Don't build the central ending. To bring back correctly drawn figures later, the better route is per-pattern reports, each with a test that compares the report against the figure's frames. That waits for your decision.

## 3. Files, interfaces and tests

### 3.1 The engine (`web/src/app/shared/visual/representation/`)

**`dispatch.ts`:**
- **Replace `TEMPORAL_STATES`** with:
  - `TEMPORAL_EVENTS: Readonly<Partial<Record<PredicateName, string>>>`: the exemptions, each with its reason
  - `TEMPORAL_AMBIGUOUS: Readonly<Partial<Record<PredicateName, string>>>`: the labels, each with why it can be either
- **`temporalExcess`** checks every predicate not in `TEMPORAL_EVENTS`.
- **`TemporalExcess`** gains `ambiguous?: true`.
- **The lack text** becomes "shows 's2' (contact, ambiguous, checked as a state) in …; it holds only in …". Existing tests match the "it holds only in" part.
- **`shownPhases`:**
  - a timeline that doesn't report gets the default (from the first stated phase to the end)
  - a still or viewpoint keeps every phase
  - a figure with no motion counts as a still (Q4)
  - single-phase representations are unchanged

**`compose.ts`:** `drawComposition` returns `shownIn` (Q3). That's the base's report, plus each shown addition: every phase, or the last phase for a kinetic possibility ring.

**`setting.ts`:** the `Figure.shownIn` comment changes. An unreported statement is no longer unchecked; it takes the default.

**`index.ts`:** exports unchanged except for the renamed lists. Nothing outside dispatch.ts imports `TEMPORAL_STATES`.

**Independence:** the engine imports nothing new and nothing from the study, Track A or any app.

### 3.2 The Lab, only with Q1's yes (`web/src/app/pages/lab/study/`)

- **`figures.ts`:** `directions()` carries a refusal for a corpus figure that's refused.
- **`study-page.ts`:** corpus refusals are shown in the existing refusal box.
- **`match-page.ts`:**
  - `figureSet` leaves refused figures out
  - "One per case" skips a case with no figure in the rotated idiom
  - the set labels' counts are computed, not written in
- **`pass-c.ts`:** the reworded E1 and E2 twins are refused like their originals. Equivalence then means "both refused".

### 3.3 New tests (`temporal.spec.ts`, beside the pilot's and the still rule's)

1. **Classification completeness:**
   - every `PredicateName` is either exempt or checked
   - each exemption and each ambiguous label has a reason
   - no predicate is in both lists
   - `contact` and `flows` are ambiguous; `passes` and `sends` are exempt
2. **Ambiguous predicates:**
   - a `contact`, and a `flows`, held in the first of two phases, drawn by an unreported timeline: refused, and the refusal says "ambiguous, checked as a state"
   - an exempt `sends` in the first of two phases: drawn
   - a `question` held in the last phase, shown by a still: refused
3. **An unreported timeline base pattern** (a test pattern with `motion: timeline` and no `shownIn`):
   - a state in the first of two phases: refused, shown in first and second
   - the same state in the last phase: drawn
   - unphased: drawn
   - in a single-phase representation: drawn
   - with a report of exactly its phase: drawn (a report overrides the default)
4. **Multi-phase additions**, on an engine-neutral fixture composed by the felt or dependency base:
   - a `located-in` addition held in the first of two phases: refused, as "composition (base …)", shown in every phase
   - a `depends-on` addition held in the second phase but drawn from the first: refused (the additions report)
   - a kinetic possibility ring: reported in the last phase only
5. **The regressions still pass:**
   - the pilot's kinetic dependency (its own report)
   - the still rule's tests
   - the "contrast" tests, rewritten with an exempt event, since `flows` is now checked

### 3.4 Existing tests and pins that change

**Golden:**
- `golden.json` loses the 24 pins named in §1.4 and §2.2: 122 → 98.
- `golden.spec.ts`: the count and comment change.

**Probe:**
- `revision-8.spec.ts` counts: 551 / 274 / 4,590 → 463 / 228 / 4,724 after item 1, then 209 / 150 / 5,056 after item 2.
- Its drift test's `STILL_REFUSED` list becomes "refused by the temporal check" and grows to the 18 figures (and P1 kinetic among the corpus).

**Specs whose expected outcomes are updated:**
- `revision-5.spec.ts`: the corpus choice table loses E1, E2 and P1 kinetic; U1 is refused in every idiom
- `revision-6.spec.ts`: U3 and U4
- `revision-7.spec.ts`: U5, U6 and U7, and the compositions they check
- `pass-c.spec.ts`: U1 is refused in every idiom; the E1 and E2 rewordings
- `match-page.spec.ts`: the Engine set is 4; the corpus sets shrink, with Q1
- `engine-adapter.spec.ts`, `measure.spec.ts`: the accepted unseen counts, 14 → 4
- `study.spec.ts`: corpus refusals, with Q1

**Engine specs:**
- `patterns.spec.ts`: the neutral motion fixture's kinetic and field figures (held in *go*, *meet*, *after*) are now refused too
- `temporal.spec.ts`: the old "a timeline that reports nothing is unchecked" test is reversed
- `dispatch.spec.ts`: none expected, since its fixture has a single phase

### 3.5 What the implementation reports

Every count above is a prediction. If a count differs, implementation stops and reports it rather than re-pinning.

## 4. Implementation order

1. **Item 1** (classification) and its tests, with the Lab handling if Q1 is yes. E1 and E2 already refuse at this step.
   - Re-pin golden (−10) and the probe (463 / 228 / 4,724).
   - Update the specs.
   - Run the full suite and both type-checks.
2. **Item 2** (the timeline default and the additions report) and its tests.
   - Re-pin golden (−14) and the probe (209 / 150 / 5,056).
   - Update the specs.
   - Run the full suite and both type-checks.
3. **The README section:** the policy, the list, the refused figures with their verdicts by drawing, and what waits.

## 5. Pass E (inspection only; your decision, kept separate)

### 5.1 The Engine set now

The Engine set is the accepted unseen cases in every idiom that draws them.

- **Before the still rule:** 20 figures over 7 texts, 11 stills or viewpoints and 9 timelines.
- **Now:** 14 figures. Every text still has at least one figure.
  - spatial 3 (U2, U3, U7)
  - kinetic 7 (U1–U7)
  - field 4 (U1, U2, U3, U6)
  - 5 stills or viewpoints: U2 spatial and field, U3 spatial and field, U7 spatial
  - 9 timelines

**Do the selection's assumptions still hold?** The procedure (§2, §7) assumes the set shows "the figures it gates": every figure the engine draws for the seven texts.

- **Literally, yes:** the page computes the set from what the engine draws.
- **In substance, no.** The six removed figures are exactly the stills that compress a multi-phase representation into one picture, the over-reading Pass E is meant to catch. Every still left is either from a one-phase text (U2) or shows no phase-limited state (U3, U7).

So the set isn't biased toward single-phase *texts*: six of the seven texts are multi-phase and all still appear. It is biased toward figures where **time is either moving or irrelevant**. The unprompted descriptions can no longer test how readers take a still that compresses phases.

**Stale materials:**
- `pass-e-procedure.md` §2 still says "Engine (20)" and "20 figures over 7 texts".
- The page's set menu still says "Engine (20)".

Per your boundary, I haven't changed either.

### 5.2 If items 1 and 2 are implemented

- **The Engine set falls to 4 figures over 2 texts:** U2 in all three idioms, and U7 spatial. Five of the seven texts would have no figure, so matching would run with 7 texts beside figures for 2. In practice the set would test only the felt pattern and one composition.
- **With Q1, the corpus sets shrink:**
  - "All" 36 → 29
  - "Spatial" and "Field" 12 → 10
  - "Kinetic" 12 → 9
  - "One per case" loses E1 and E2 in every rotation, and P1 when its rotation lands on kinetic

  Every count under "Figures" in procedure §2 would be wrong.

### 5.3 The decision you need to make before Pass E runs

**What should Pass E test while the engine refuses figures for temporal reasons?**

**(a) Run on what the engine draws when the session runs.** Accept the smaller set, and report the selection as survivors of the temporal checks. Simple, but after items 1–2 the Engine set no longer tests multi-phase drawing at all.

**(b) Fix a figure list now, from a stated engine state.** For example, the figures as of the still rule. Pass E would then show some figures the engine now refuses. That tests readers on figures known to exceed their source: useful as a measure of over-reading, but no longer "the figures it gates".

**(c) Defer Pass E until the refusals are settled.** That means your phase decision (U3, U4, U6) and the per-pattern reports for figures refused although drawn correctly. Then rebuild the set and its counts from the engine and decide sizes. Coverage would be restored where the drawing is right, and the set would mean what the procedure says.

**My recommendation:** (c). Whichever you choose, the procedure's figure counts and the page's "Engine (20)" label need updating before a session, and that's a Pass E materials change for you to authorize.
