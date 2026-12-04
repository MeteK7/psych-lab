# CS3 in one scene: Stage 1b review (2026-12-03)

**Covers:** Stage 1b. The in-place direction reviewed in Stage 1a, carried to CS3's second situation, "In a group chat, your suggestion gets no reactions", through Steps 2–5. The first situation ("Your manager moves your weekly meeting without saying why") keeps working unchanged, and both can be chosen on the same page.
**Where:** the Lab page `/lab/cs3` (development build only). It records nothing.
**Status:** superseded in part by the refinement: [`cs3-stage-1b-refinement.md`](cs3-stage-1b-refinement.md) fixes findings 1, 2 and 4 below and measures what this review couldn't. Nothing has been proposed for CS3 integration yet.

Screenshots are in [`cs3-stage-1b/`](cs3-stage-1b/). Unlike Stage 1a, they were taken at the Browser pane's own size (496 × 364), because the pane could no longer be widened. The lines stay sharp, because strokes don't scale, but the whole scene is small. Small details are shown again in a cropped close-up where it matters (screenshot 07). Reduced motion was emulated, and the page was stacked into one column for capture, as in 1a.

## What was built

| File | What changed |
|---|---|
| `web/src/app/pages/lab/stage/semantic/cs3-meanings.ts` | A new meaning for the group chat: you, the group (several), your suggestion, and the conversation it sits in. It says three things as reported: you sent it to the group, it is in the conversation, and the group's reaction is none. Why is held as unknown, and there is one reading per CS3 explanation. The find-out steps are now made per situation (`findSteps`), so "ask" goes to the group here and to the manager there. |
| `web/src/app/pages/lab/stage/in-place.ts` | The composer learned five things. Each one is driven by a predicate or a count, never by a situation id (the domain-word audit still passes). See the next table. |
| `web/src/app/pages/lab/cs3/lab-cs3-page.ts` | A **Situation** select (native, labelled). Choosing a situation starts again at Step 2 and forgets everything picked. |
| `web/src/app/pages/lab/cs3/cs3-flow.ts` | The text alternative now describes each situation's own "what happened" (from the meaning's draft words). |
| `in-place.spec.ts`, `lab-cs3-page.spec.ts` | Every check now runs for both situations. There is also a new check that every reading and step is a valid S12 representation when joined to the situation's own (see **Verification**). |

**What the composer learned:**

| Meaning | How it is drawn | Used by |
|---|---|---|
| A person element with a count above one | That many figures, smaller, side by side, named once | "The group" |
| A place whose look is a conversation | A surface between you and the others. What was sent into it sits on the sender's side, from the top down. Anything a reading adds to it goes below, in the room left. | What happened |
| `reacts` with kind `none` | Under what was said, the place where reactions would be: an empty dotted pill | What happened |
| `displaced` (something pushed along by things after it) | As many dotted items as the count says, filling the room below it | buried |
| `exchange-absent` in a reading | An empty dotted speech shape, outside what happened, on the side of the one who would say it | bad idea |
| `form` with a feature word | A dotted ring at its corner with the content's own mark (here "?"). It is drawn only if the content gives a mark. | unclear |
| `part-of` a group | A dotted ring around some of the group's figures, never all | agree |

**Unchanged:**
- CS3 (`experiences/cognitive-shifts/*`) and its content JSON;
- P4 (`pages/lab/study/cases.ts`);
- the S12 contract and the `shared/visual` public API;
- the existing stage (`stage.ts`) and the generator (`semantic/depict.ts`).

There was no paid request, no artwork generation and no git operation.

## Verification

- **Final run:** the full web suite (`npx ng test --watch=false`) passes: 1747 tests in 103 files, after all fixes below. (The canvas "not implemented" lines it prints come from the test environment, as before, and are not failures.)
- **The two CS3 Lab specs:** 95 tests, up from 46 in Stage 1a, because every check now runs for both situations.
- **New in the specs:** each reading, and each find-out step, joined to its situation's representation, has to pass the S12 representation check. This caught one real mistake: "It wasn't clear what I was suggesting" was first written as a question. Questions must be held as unknown, so it became `form` (the suggestion's form: unclear), which is what the reading says.
- **Browser:** every state of the group chat was captured (screenshots 01–20). The meeting situation was looked at again after the change (screenshot 21).
- **Not verified:** live motion, for the same reason as in 1a (the window gets no animation frames), and measured contrast.

## Each state, and what a person should understand from it without explanation

| # | State | What a person should understand |
|---|---|---|
| 01 | Step 2, after picking and rating | You sent something to a group, it is sitting in the conversation, and nothing came back. Around it is space for what you don't know. |
| 02 | Step 3, nothing looked at | The same, with one equal mark per explanation underneath. |
| 03 | Step 3, "It got buried…" | Possibly, more things came after your message and filled the conversation below it. |
| 04 | Step 3, "They think it's a bad idea…" | Possibly, something wasn't said to you: an empty speech shape, held back on the group's side, outside what happened. |
| 05 | Step 3, "Everyone's waiting for someone else to answer" | Possibly, an answer belongs in the conversation on the group's side, and it isn't there yet. |
| 06, 07 | Step 3, "It wasn't clear what I was suggesting" | Possibly, something about your message itself was unclear: a small dotted ring with "?" at its corner. At pane size it is hard to see; 07 is the close-up. |
| 08 | Step 3, "Some people agree but didn't think to react" | Possibly, some of the group, not all, are singled out: a dotted ring around two of the three. |
| 09 | Step 3, "Something I haven't thought of" | Possibly, someone or something else: an open figure, with its words. |
| 10 | Step 3, your own added reading | The same open figure, with your words (a neutral test sentence was used, no personal text). |
| 11 | Step 4, nothing chosen | What happened, unchanged, with every explanation still only possible. |
| 12 | Step 4, ask | Your own next step: a message from you, in the conversation, drawn in the dashed "intended" line, not the dotted "possible" one. Nothing comes back. |
| 13 | Step 4, check | Your own step: something at your side to look at. Nothing is revealed. |
| 14 | Step 4, wait | Your own step: a clock on your side. |
| 15 | Step 4, leave | Nothing is added. The text alternative says so. |
| 16 | Step 5, before the rating | No picture: "The closing picture comes after the rating." |
| 17 | Step 5, after the rating | The scene, quiet, with its equal marks. Nothing about either rating. |
| 18 | Dark scheme, "waiting" | Same picture, dark. |
| 19 | Approved art (derived figures), "agree" | The same composition with the approved figures. Nothing new was generated. |
| 20 | Baseline (side-by-side), "buried" | See **The baseline**. |
| 21 | The meeting situation, "Something else had to go in that slot" | Unchanged by this stage. |

## Integrity checks

These hold for both situations, in the specs and in the captures:

- What happened is identical in every state, and it cites only reported statements.
- Before the Step 2 rating, no explanation is drawn. In Step 2, nothing is drawn around the event.
- Every reading has the same mark and the same "possible" style. The first reading is named in text only ("· your first reading" on its button). No two readings are drawn the same.
- A reading cites only its own statements. Anything possible is never drawn solid.
- No minds are drawn: no thought bubbles, faces or gestures. The two readings about what people think ("bad idea", "agree") are drawn only through what would be around the event.
- Step 4 reveals, favours or removes nothing. No step draws an answer.
- The Step 5 picture appears only after the rating and carries nothing about it.
- Looking never ticks. Switching situation resets everything. Nothing is stored or sent, and the source has no store, HTTP or storage use (tests).

## Semantic fidelity, reading by reading

- **What happened.** Faithful and recognisable: you, the group, your message in the conversation, and the empty place where reactions would be. That last one is the core of the situation, and it is drawn as an absence (an empty dotted pill), not as a sad sign.
- **buried.** Faithful to "it got buried": things after it, filling the conversation below. "People haven't really read it" is not drawn: nobody's reading can be shown without inventing it.
- **bad idea.** Draws only "something not said to you, held back on their side". "They think it's a bad idea" is not drawn, as Q3 requires. Without the caption this could be any unsaid thing. It is the weakest picture of the six, by design.
- **waiting.** Draws "an answer that belongs there, not there yet". Close to "bad idea" in kind (both are empty speech shapes): they differ by place, inside the conversation for "waiting" and held back outside for "bad idea". That difference is real in the meaning, but it is subtle in the picture.
- **unclear.** Faithful in meaning (about your message, not about them), but the mark is too small to notice at the pane's size. It needs to be bigger or closer to the message (finding 2).
- **agree.** "Some, not all" reads well. "Agree" and "didn't think to react" are not drawn, as Q3 requires.
- **Something else / own reading.** Open figure with their words, as in 1a.
- **Steps.** Ask, check and wait read as your own steps. Ask is drawn inside the conversation, which fits this situation better than the meeting's. Leave still draws nothing (open question 3 from 1a).

## The baseline (existing side-by-side stage, same meaning)

- **What happened.** Here the existing generator does better than for the meeting: a phone with a message in a thread (screenshot 20). The group and the missing reactions are not drawn.
- **Readings.** It has no picture for any of the six, and says so: "No picture for this yet".
- **Conclusion.** For this situation too, the in-place scene is clearly the more expressive of the two.

## Accessibility

- **Situation select.** Native `<select>`, labelled "Situation", reachable by Tab. Choosing a situation starts again at Step 2.
- **Text alternative.** Every state has one, and it now names the situation's own event ("Between you and the group, your suggestion sits in the conversation, and the place where reactions to it would be is empty."). **Draft wording, for your review.**
- **Everything else** is as checked in 1a (same controls, same focus behaviour).
- **Light and dark** were checked by eye (screenshots 17–18).

## Defects found and fixed during this stage

1. **The conversation was invisible.** It was drawn in the "screen" style, which has no fill or edge in the scene. It now uses the "plane" style (screenshot 01).
2. **A name too close to a ring.** "The group" sat 2.4 units from the "agree" ring. The name was raised, and the ring adjusted.
3. **A reading the contract rejects.** "Unclear" was first a question (see **Verification**).
4. **A domain word in shared code.** A helper's name tripped the domain-word audit. It was renamed.

## Limitations and findings, unfixed

1. **Everything is small at pane size.** The scene was laid out for the 1440-px desktop it is meant for. In these captures the dotted additions are faint. On a desktop window the stage column is wider, so they are larger, but by how much depends on the window. I have not seen them there in this session.
2. **The "unclear" mark is too small** (screenshot 07). A fix would be a larger ring, or one around the whole message. I left it for your view on whether the idea is right first.
3. **"bad idea" and "waiting" are close** (both empty speech shapes, told apart by place). That is the Q3 limit you foresaw, now shown. It is not hidden: the captions carry the difference.
4. **The group's three figures touch** at the shoulders. They read as a group, but crowded.
5. **The surrounding region is still large and empty** until an explanation is looked at (as in 1a).
6. **Leave and the Step 5 frame** are unchanged from 1a (open questions 3 and 4).

## New draft words (in `cs3-meanings.ts`, marked as drafts)

- `el.group`: "The group"
- `ft.unclear`: "?"
- `alt.event` for both situations (the text alternative's description of what happened)

## Open questions for you

**Still open from Stage 1a:**
1. Does "the manager moved it" need to be in the picture (contract change), or is the caption enough?
2. Should "I'll leave it" show something (for example the viewer turning away, calm), or stay as nothing added?
3. Should the Step 5 frame differ from the Step 4 scene? If so, how should it close without reading as a result?
4. Which draft wording to keep (the 1a list, plus the new words above)?
5. Should CS3's own focus loss after Done be fixed in CS3?

**New:**

6. Should the "unclear" mark be made larger, or drawn around the whole message?
7. Are "bad idea" and "waiting" distinct enough with captions, or should one of them be drawn differently? Drawing them differently would mean saying more than the reading says.
8. Do you approve Stage 1b, so that I may write a proposal for CS3 integration? The proposal would be a plan only, with nothing changed in CS3, and would cover where the scene sits in CS3's layout, the content review it needs, and what stays Lab-only.
