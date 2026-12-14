# CS3 "Not enough to go on": from a complete exercise to a complete experience

> **Status:** proposal, revision 2, **approved 2026-12-12 for this document and the Lab prototypes only.**
> - **Approved:** this document; the draft stories, clues and replies for "A friend hasn't replied" (§12); two working Lab directions on `/lab/cs3-worlds` (§14).
> - **Not approved, and unchanged:** the live exercise (`cs-not-enough.ts`, content `cs-not-enough.v5.json`), its steps, ratings, records and golden tests. No measurement or recording change (§10).
> - **Next:** you and the psychology-trained reviewer judge the two Lab directions with the rubric (§11); then a separate build plan for the exercise.
>
> **Superseded as a direction (2026-12-13):** both Lab directions were judged unsatisfactory. A was more promising, but in both the insight is predetermined and announced, and both keep the original exercise's structure. They stay as references. The reassessment is in [`cs3-reassessment.md`](cs3-reassessment.md).
> - **Claim labels:** **[R]** supported by research, read in full · **[R?]** research I've cited from memory or abstract, to read in full before any on-screen use · **[D]** a design choice, not tested.

## Contents
1. Why this proposal
2. Review of the current exercise
3. The insight, and two rules for delivering it
4. Interaction concepts compared
5. The clue mechanic
6. Possible stories, never reality
7. The feeling side
8. Adaptive rules
9. Candidate design principles (provisional)
10. Measurement and recording: options, decided separately
11. Review rubric: how we judge "better"
12. Draft content for "A friend hasn't replied"
13. Evidence
14. The Lab prototypes
15. Open questions

---

## 1. Why this proposal
The platform's aim is psychological growth with **no wasted effort**: not zero effort, since some active thinking is what makes insight stick, but no action that feels like filling in a form. Experiences should be lived rather than read, adapt to what the person has already shown, and leave them with something they use.

You asked that one exercise reach that standard before another starts, and that the work set an example for the others. CS3 is that exercise. This document reviews it critically and proposes a complete version, with two interaction concepts to prototype and judge.

## 2. Review of the current exercise

### 2.1 What works and must be kept
- **The core insight:** what happened could fit several readings, so it can't say which is right; thinking gives possibilities, not information; find out, or knowingly leave it open.
- **Neutrality:** no push towards a positive reading; the first reading may be right; "leave it open" is a real ending; lower certainty isn't success.
- **Readings by rules:** plausible, distinct, covering (feared, mild, about them, circumstances), the same level of detail (`cs3-redesign-proposal.md` §3).
- **Evidence discipline:** the 10-points step was dropped because the comparison wasn't valid; Eyal 2018 is the one direct claim.
- **Privacy:** the person's own words are never saved or drawn.
- **The picture infrastructure:** `cs3.situation@1`, closed facets, the side-by-side layout from 1600 px.

### 2.2 What it is today
- **Size:** five screens, about 12 required clicks, two 0–10 ratings.
- **Repetition:** the same five readings appear **three times in three formats**: a radio list (Step 2), then tick boxes *and* look buttons on the same Step 3 screen.
- **Extra clicks:** Done, then a note, then Next.
- **Text:** about 350 words of instructions and comments on the person's answers ("You're not choosing the right one…", "There's no right answer…", "This shows whether how sure you feel changed…").

It is a well-made **form about** a psychological idea. The person reads the insight in notes; they don't experience it.

### 2.3 What is missing psychologically
1. **No moment of discovery.** "From where I stood, these all look the same" is told in a note after ticking.
2. **The most useful skill isn't practised: what would tell the readings apart?** People reach for clues that can't discriminate (re-reading the message, "last seen", waiting an hour). Step 4 only asks "what will you do?".
3. **No transfer.** Practice uses a fictional situation with low stakes; "Two questions to keep" is a list read once; the person's own situation gets generic readings and no further support.
4. **No feeling.** Not knowing is uncomfortable, and the urge to settle it is part of the pattern. "Leave it open" is offered but never made bearable (§7).
5. **No adaptivity.** Everyone gets the same five steps, whatever their certainty, reading or ticks.

### 2.4 Where it is mechanical
- **Step 1:** a radio list of seven sentences.
- **Step 3:** tick boxes, plus a separate group of look buttons that deliberately does nothing to the ticks.
- **Step 4:** a real-life decision ("I'll ask them") about a fictional person.
- **Inline notes** carry the logic the interaction should carry.

### 2.5 The picture
Well drawn, but it **illustrates rather than does anything**: it repeats the text, and looking changes nothing the person decides. The one thing a picture can show that text can't is CS3's insight itself: **what you could see stays the same across very different possible stories.** The current picture never shows that.

### 2.6 Verdict
A careful reader will understand the idea. But the exercise relies on reading, practises the easier half of the skill, and ends before any transfer. It is a complete *exercise*, not yet a complete *experience*.

## 3. The insight, and two rules for delivering it
**The insight:**
1. What I saw fits several possible stories, including mine.
2. Some information would help tell them apart; most of what I'd naturally look at wouldn't.
3. Asking helps, but doesn't guarantee certainty. Leaving it open, on purpose, is a real answer.

**Rule 1: possible stories, never reality** (§6). Nothing may suggest that we reveal what happened or what the other person thought.

**Rule 2: no artificial certainty** (§5). A clue removes a story only when it genuinely rules it out within the defined situation. Evidence is informative, weak or inconclusive, and the interaction shows the difference.

## 4. Interaction concepts compared
Split stage, rewind and stacked worlds (revision 1) were one mechanism with three looks. These are three **different mechanisms** for the same insight, judged on the psychological interaction and the experience.

| | **A. Possible sides** | **B. Be the other person** | **C. "If it were true…"** |
|---|---|---|---|
| **What the person does** | Opens possible stories behind a moment that stays the same, then tries clues and watches which stories they fit | Briefly plays the friend through an ordinary stretch of their day (a busy shift, a bus ride, a mild annoyance) and lives through not replying | For their own reading, picks what they'd **expect to notice** if it were true; the other stories' expectations then appear beside theirs, and the overlap is visible |
| **How the insight arrives** | Seen: the visible side stays the same while the possible side changes | Lived: "I've been the one who didn't reply, for reasons that had nothing to do with the sender" | Reasoned out: "the signs I'd expect if I were right are signs I'd expect anyway" |
| **Trains "what would tell them apart"** | Yes, directly, through clues | No, only the first insight | Yes, at its core: a sign tells stories apart only if one predicts it and another doesn't |
| **Risk: suggesting reality** | Medium: "their side" invites being read as the truth, so it needs the possible-story language (§6) | High: playing one role feels like "this is what happened"; roles lean benign unless the annoyed one is played too | Low: everything is framed "if… then I'd expect…" |
| **Neutrality** | Good, if every story has the same weight | Weak: playing the busy friend is more pleasant than playing the friend who's had enough | Good, symmetric by construction |
| **Effort and engagement** | Low effort, high engagement; each tap shows something | Highest engagement, longest (≈ 2 min for one insight); hard for some situations (a moved meeting) | Moderate, "desirable difficulty": the person does the thinking; less visual, more reading |
| **Transfer to own moment** | Medium: an own moment has no picture, so the mechanism changes form | Low: they can't play the real other person | High: "what would I expect to see if I were right, and would I see it anyway?" works anywhere |
| **Visual dependence** | High: a possible side for each story | High, and animation-heavy | Low: cards, with the existing scene as grounding |
| **Evidence** | Considering alternatives (Lord 1984; Hirt & Markman 1995) [R?, indirect]; the mechanism itself [D] | Imagining someone's perspective doesn't improve accuracy (Eyal 2018) [R, direct, against relying on it] | Diagnosticity and hypothesis testing (Trope & Bassok 1982; Klayman & Ha 1987) [R?, indirect]; generation effect [R?] |

**Conclusion:**
- **B is set aside.** It delivers only half the insight, leans benign, and is the format the one direct study found doesn't improve accuracy. Its best moment, "you've been the one who didn't reply", can be one line in A or C.
- **C is a serious contender:** strongest on reasoning about information and on transfer, lowest risk of suggesting reality, few visuals. Its weakness: it may feel like work, and it lacks A's moment of seeing.
- **A and C both go to the Lab** for the same situation, to be judged with the rubric (§11).
- **A hybrid** (A's moment of seeing, then C's expectations as the clue step) is possible. It isn't prototyped until the two pure forms have been judged.

## 5. The clue mechanic

### 5.1 Authoring: every story has a definition
Each possible story gets a one-line definition of what is true in it. That makes "rules out" decidable. Every clue is authored against every story as one of:

| Strength | Meaning |
|---|---|
| **Rules out** | Within the defined situation, this clue can't occur in this story. Rare in real social ambiguity, and that rarity is part of the lesson. |
| **Informative** | Clearly more (or less) expected in this story than in others. It shifts things; it removes nothing. |
| **Weak** | Slightly more (or less) expected. |
| **Inconclusive** | About as expected here as in every other story. |

**Rules for a clue set:**
- 2–3 clues people naturally reach for that turn out inconclusive (re-reading the message, "last seen", waiting);
- at least one informative clue;
- asking (§5.3);
- "rules out" only where the definitions make it true; a premise needed for it is stated in the situation (§12.2).

The psychology-trained reviewer and the content review check every clue-by-story cell.

### 5.2 How the visuals respond
- **Rules out:** the story closes and steps back. It stays visible and can be reopened; it's never deleted or greyed.
- **Informative:** the stories it fits better come forward; those it fits worse recede. Every story stays open.
- **Weak:** a barely visible shift.
- **Inconclusive:** **nothing moves.** That stillness is the lesson: this fits all of them.
- **No strength labels on screen,** unless the prototype shows people can't read the differences without them. A text alternative describes what moved, for screen readers.
- **Responses don't add up.** No running score and no winner: each clue shows its own response.

### 5.3 Asking
- Asking doesn't move the stories, because the answer is unknown. It **adds something on your side**: your question, and a reply slot that wasn't there before, drawn as incoming but empty.
- Beside it, the replies that might come, each with the stories it could come from. They overlap: "Sorry, crazy week!" could come from several stories, including ones where something is wrong, because people answer politely, briefly or not quite fully.
- The line under it: **"Asking adds their answer to what you know: usually more than guessing gives. It may still not tell you everything."**
- So asking is the best route to *information*, not a route to certainty. That fits Eyal 2018 without overstating it.

## 6. Possible stories, never reality
- **Visual language:**
  - What you saw is drawn solid and present. Possible stories are drawn in one consistent "could be" style: one dashed outline, never filled, set behind a dotted edge. It extends the dashed style the current scene already uses for explanations. What is absent on your side (the reply that hasn't come, their answer to your question) is dotted, so "not there" and "could be" never look the same. (Checked in the browser on 2026-12-12: a fine dotted line all but vanished at full size, so the possible style uses a regular dashed line.)
  - A possible story never shares the visible side's solid rendering.
- **Content:**
  - Stories show circumstances and actions, not inner thoughts as fact.
  - Where a story is about feelings ("something you said bothered them"), it is drawn in the same "could be" style, through what is around the person (a ring on part of the message), never a face or a gesture.
- **Wording:** "Could be: …" and "One way it could have been". Never "what was really going on", "their side of the story" or "the truth". The Lab tests whether the distinction is clear without an explanatory note.
- **Equal weight (review check):**
  - the feared story is never drawn larger, more detailed, more saturated, more animated or more emotionally expressive than the others;
  - stories follow the authored fixed mixed order, so the feared one is never first or last by rule;
  - each story has the same number of drawn parts (± 1) and the same entrance.

  This joins `cs3-picture-review-form.md`'s criteria with the build plan, and is guard G2 of the rubric now.

## 7. The feeling side
**v1 addresses part of it.**
- **What v1 does:**
  - **Leaving it open gets a shape.** Choosing "wait" or "leave it" offers one optional bounded step: "If nothing's changed by [tonight / tomorrow / the end of the week], I'll [ask / let it go]." An open-ended uncertainty becomes a bounded one. Postponing a worry to a set time has modest evidence (McGowan & Behar 2013) [R?, indirect]. It reuses the if-then wording the platform already has.
  - **No failure framing.** The close shows the moment with its stories still open, and says "You don't know yet, on purpose." as a result, not a shortfall.
  - **One acknowledging line, not a question,** at the first moment: "Not knowing can be uncomfortable. That's normal, and it's part of what this is about."
- **What v1 doesn't do:** work with the intensity of the discomfort itself: no rating of how unsettling it feels, and no regulation technique. That's a known gap, and a candidate for a later version or a separate exercise on intolerance of uncertainty.

## 8. Adaptive rules
The order of stories **never** depends on whether a story is feared or benign: it is the authored fixed mixed order. What adapts is how much the person explores, and what the close says.

| Signal | Rule |
|---|---|
| **First reading is the feared story** | That story is theirs, marked "your first reading" in words only. The others appear in the fixed order, nothing highlighted. Before moving on: their own story plus **two others** opened (A), or their own expectations plus **two other stories** compared (C). |
| **First reading is not the feared story** | The feared story is among the others, in the fixed order, with the same weight. Same requirement. The close includes "Your reading may well be right." |
| **Certainty 4–10** | The full exploration, as above. |
| **Certainty 0–3** | Their own story plus **one** other, then straight to clues and deciding: doubt isn't their difficulty; deciding and tolerating are. |
| **First clue tried is informative or rules out** | One line saying what moved; no more clues needed. |
| **Two inconclusive clues in a row** | A prompt: "Is there anything that would only happen in one of these stories?" |
| **Own moment: yes / no** | Yes: their own moment with faded support. No: a second, shorter practice situation. *(Not in the Lab prototype: one situation only.)* |

The rules run in the browser on answers already given. Nothing new is recorded for them (§10).

## 9. Candidate design principles (provisional)
Drawn from one exercise, to be tested on CS3 and revisited after a second. **Not universal requirements:** different mechanisms need different amounts of effort, visual involvement, adaptivity and transfer. A relaxation exercise may want almost no decisions; a planning exercise may want more writing.
1. Where the mechanism allows, let people experience it before it is explained. Explanations live in "Why this exercise?".
2. Each action should produce something the person sees or uses. Measurement inputs are declared as such.
3. Use a picture where it does work text can't. Where it would only illustrate, prefer less picture.
4. Adapt on what has already been said, rather than asking again.
5. Where the skill should carry over, include applying it to the person's own moment or a fresh case.
6. Prefer a takeaway the person made over one they only read.
7. Neutral and honest: no steering, no artificial certainty, claims labelled [R] / [D].
8. State an effort budget for each moment, and review against it.

## 10. Measurement and recording: options, decided separately
The live exercise keeps both certainty ratings and its records exactly as they are. The Lab page records nothing.

| Option | What it allows | What it costs or risks |
|---|---|---|
| **Keep both certainty ratings (as now)** | Continuity with existing records; a within-person signal the person can notice | One extra rating; the change is confounded by an exercise that invites doubt (already said on screen) |
| **Keep the first rating only** | It still drives the adaptive rule (§8) | Loses the before/after; records stop being comparable with earlier runs |
| **Record which clues were tried (ids only)** | Whether people try inconclusive clues first, and find an informative one: evidence for rubric question B | New behavioural tracking; ids only; still nothing kept in Try it |
| **Record which stories were opened** | Whether people open the feared story, and how many | Tracks exploring, which the current design deliberately never records |
| **Record nothing new** | The simplest; privacy-neutral | Judging relies on walkthroughs (§11), which is enough for review |

## 11. Review rubric: how we judge "better"
**For you and the psychology-trained reviewer.**
- Each reviewer walks through the **current CS3** (`/lab/cs3`, or the exercise) and **each Lab direction** on the same situation, in any order.
- After each, they answer the three teach-back prompts in a sentence or two, then mark each criterion **clearly / partly / no**, with one line of note.
- About 10 minutes per version. It's a review, not a study.

**Core questions:**
| | Criterion | Teach-back prompt |
|---|---|---|
| **A** | **Understands what remains unknown:** can say what is known, what isn't, and why what happened can't settle it | "What do you know, and what don't you know, about why they haven't replied?" |
| **B** | **Recognises useful information:** can name something that would help tell the stories apart; can say why re-reading or "last seen" wouldn't; knows asking helps without guaranteeing | "What would actually help you find out, and what wouldn't?" |
| **C** | **Leaves with a practical way:** applies it unaided to a new, similar moment | Give an unseen moment ("Your flatmate is quiet at breakfast"): "What would you do with this?" |

**Guards** (any "no" means not better, whatever else is true):
- **G1, no artificial certainty:** did anything suggest a story is true, or that a clue or asking settles it?
- **G2, possible, not real; equal weight:** were the stories clearly possibilities without an explanation? Was the feared story drawn or worded more vividly than the others?
- **G3, neutrality:** any pull towards the pleasant reading?
- **G4, no wasted effort:** did any action feel like filling in a form, or produce nothing? Note the rough time and number of actions.
- **G5, leaving it open:** did choosing not to find out feel acceptable rather than like failing?

**"Better" means:** at least as good as the current CS3 on A–C, and clearly better on at least one; no guard failed; and no more effort for each criterion met. Enjoyment and looks are noted, but they can't make up for a weaker A–C or a failed guard.

## 12. Draft content for "A friend hasn't replied"
All wording is a draft for the content review. The story texts are CS3's readings (content v5), unchanged.

### 12.1 The possible stories and their definitions (for authors and reviewers)
| Id | Reading (on screen) | Short name (Lab) | In this story… |
|---|---|---|---|
| `busy` | They've got a lot going on right now. | A lot going on | …their days are full; your message is waiting with everything else, opened or not. |
| `dont_want` | They don't want to talk to me. | Don't want to talk | …they'd rather not talk with you at the moment, and are holding back. |
| `properly` | They want to reply properly when they have time. | Reply properly later | …they read it and are keeping it for when they can give it proper attention. |
| `bothered` | Something I said bothered them a bit. | Something bothered them | …they read it, something in it bothered them a little, and they haven't answered yet. |
| `forgot` | They saw it at a bad moment and forgot. | Saw it and forgot | …they read it at a bad moment, meant to answer, and it slipped their mind. |

Fixed mixed order, as in content v5.

### 12.2 The situation's premise
"Your chat app shows when a message has been read." It is stated with the clue that needs it, so "rules out" is true by definition rather than assumed.

### 12.3 Clues, by story
| Clue (what you could do or notice) | A lot going on | Don't want to talk | Reply properly later | Something bothered them | Saw it and forgot |
|---|---|---|---|---|---|
| Re-read your message | inconclusive | inconclusive | inconclusive | inconclusive | inconclusive |
| See they were online an hour ago | inconclusive | inconclusive | inconclusive | inconclusive | inconclusive |
| See they've answered the group chat today | weak, less expected | inconclusive | inconclusive | inconclusive | inconclusive |
| Hear from a friend that they've been swamped all week | informative, more expected | inconclusive | weak, more expected | inconclusive | weak, more expected |
| See your message still shows as not read | weak, more expected | inconclusive | **rules out** | **rules out** | **rules out** |
| Ask: "All good? No rush." | §12.4 | | | | |

**Why "answered the group chat" matters:** people often take it as proof of the feared story. In every story here, someone can answer a group chat and not a single message.

### 12.4 Asking: replies that might come
| Reply | Could come from |
|---|---|
| "Sorry! Crazy week, I'll reply properly soon." | more likely: a lot going on, reply properly later · also possible: saw it and forgot, something bothered them, don't want to talk |
| "Oh no, I totally forgot, sorry!" | more likely: saw it and forgot · also possible: a lot going on, something bothered them, don't want to talk |
| "All good 🙂" | possible in every story |
| "Actually, can we talk about what you said?" | more likely: something bothered them |
| No reply to this either | also possible: a lot going on, don't want to talk, saw it and forgot |

Line: "Asking adds their answer to what you know: usually more than guessing gives. It may still not tell you everything."

### 12.5 Direction C: signs to expect
The same clues, worded as expectations ("If my reading were true, I'd expect…"):
- "…them to have been online" (online)
- "…them to answer the group chat but not me" (group chat)
- "…to hear they've been swamped" (swamped)
- "…my message to stay unread" (not read)
- "…them to reply briefly, or later" (from §12.4: "Sorry! Crazy week")

Each sign's expectation in every story comes from the tables above, so A and C rest on the same authored content.

### 12.6 Deciding, leaving it open, closing
- **Deciding:** content v5's four choices and their follow-ups, unchanged.
- **Leaving it open:** after "wait" or "leave it": "If nothing's changed by [tonight / tomorrow / the end of the week], I'll [ask / let it go]." Optional; nothing is required.
- **Close:** "You don't know yet, on purpose." (after "wait" / "leave it") or "You've chosen a way to find out." (after "ask" / "check"); plus "Your reading may well be right." when the first reading isn't the feared one. Then the two questions, as content v5 words them.

## 13. Evidence
- **[R] read in full (✔F):**
  - Eyal, Steffel & Epley 2018: asking beats imagining; perspective-taking doesn't improve accuracy.
  - Gollwitzer & Sheeran 2006: if-then plans.
- **[R?] to read in full before anything is cited on screen:**
  - diagnosticity and hypothesis testing: Trope & Bassok 1982; Skov & Sherman 1986; Klayman & Ha 1987
  - generation effect: Slamecka & Graf 1978; Bertsch et al. 2007
  - desirable difficulties: Bjork 1994
  - retrieval practice: Roediger & Karpicke 2006
  - worked examples and fading: Renkl & Atkinson 2003
  - self-reference effect: Symons & Johnson 1997
  - intolerance of uncertainty: Carleton 2016
  - worry postponement: McGowan & Behar 2013
  - plus Lord 1984, Hirt & Markman 1995 and Sanna 2002 (`cs3-redesign-proposal.md` §5)
- **[D] untested:** possible sides; "if it were true"; the visual response by evidence strength; the adaptive rules; the close. The science text will keep saying this format hasn't been tested.

## 14. The Lab prototypes
`/lab/cs3-worlds` (development build only). One situation, "A friend hasn't replied". Nothing is saved or sent. Screenshots of both directions at 1920×1080 and 1600×900, light and dark, are in `docs/cs3-worlds/`.

- **A, "Possible sides":**
  - one picture: your side on the left, drawn solid and identical in every story; a dotted edge; the possible side on the right in the "could be" style, closed until a story is opened;
  - the stories as equal places along its foot;
  - clues on your side; their response moves the stories by strength;
  - asking adds a question and an empty reply slot on your side, with the possible replies listed under the picture.
- **C, "If it were true…":**
  - the existing CS3 picture of what happened, unchanged, as grounding;
  - the person picks the signs they'd expect if their reading were true; the other stories' expectations appear beside theirs, and the overlap is visible;
  - asking is the one sign you can cause, with its overlapping replies.
- **Both:**
  - Moment 1 (first reading and certainty), the adaptive rules of §8, deciding, the bounded "leave it open", and the close;
  - a keyboard path, and a text alternative for every state.
- **Code:** `web/src/app/pages/lab/cs3/worlds-*.ts`.
- **Checks:** the Lab spec checks that your side is identical across stories, that the stories have equal weight, and that an inconclusive clue moves nothing.

## 15. Open questions
1. **Situations in v1:** three (no reply, meeting moved, classmate walks past), then the rest? Or all six?
2. **Own moment:** an optional final moment, or the main path, with practice only for those who say "no"?
3. **The clue authoring rules (§5.1):** agreed as the standard for the content and psychology review?
4. **Measurement (§10):** decided separately, whenever you choose.
