# CS3 after the self-test (2026-12-14)

Findings: [`cs3-walkthrough/findings-2026-12-14.md`](cs3-walkthrough/findings-2026-12-14.md). For discussion only. Nothing is built or changed.

## Honest assessment

### Does "a move that holds up whichever way it is" survive?
**Not as the mechanism.** It assumed three things, and your moment broke all of them:
- **a move is one clear action** (yours was a stance: watching);
- **there are two clean possibilities** ("nothing to do with you" has nothing at stake);
- **regret can be judged in each** ("about you" depends on what you did, which you don't know).

**What survives is smaller and truer.** What people do *while* they don't know matters. The most common thing they do is try to get the answer from sources that can't give it: re-reading, checking, replaying, and **watching the other person for signs**. Your watch-mode is exactly that.

**What changes:**
- CS3's purpose stays: missing information, and responding constructively.
- The practice moves from "choose a move that survives both stories" to **"notice where you're looking for the answer, and whether that source can give it"**.
- "Something you'd be fine having done either way" can appear as a thought at the end, not as the core.

### Can a fixed, non-AI script respond to a person's own moment?
**Not to what they type.** A script can only respond to choices it anticipated. In your run, the sentence that mattered most was typed, and so it was invisible. There are three ways forward:

1. **Authored situations rich enough that every branch fits.**
   - Gains: reliable, reviewable and safe.
   - Cost: the person meets our moment, not theirs, so recognition and transfer are weaker.
   - Works best if the situation unfolds and is lived, not asked about.
2. **Interpreting their text with Gemini.** This is the only option that could actually hear "watch-mode". Its implications, plainly:
   - **Real words leave the device.** It sends a real person's words about a real relationship, including a third person, to Google.
   - **It changes our data policy.** Our rule so far is *synthetic texts only*, so this would be a deliberate change of policy, not a step already allowed.
   - **Which tier matters.** My record says the account moved to a **paid** tier on 2026-11-30, with every paid run going through the approval ledger. If a **free-tier** key is meant, Google's terms differ (free-tier content may be used to improve its products). Check this before any use.
   - **The model can misread.** It can give advice, take sides, or say what the other person "probably" feels, which breaks "possibilities, never reality". It would have to be confined to reflecting the person's own words and asking one question, with a fixed fallback when it fails.
   - **A safe first scope:** a Lab-only experiment on your own and the psychologist's moments, with consent for each run, and nothing stored.
3. **Something else: a mechanism that doesn't need to understand the moment.** The person supplies the material (their signs, their hunch, a date, what happened), and a content-independent structure arranges it so that something becomes visible. Nobody has to read it.

**Recommendation (not a decision):**
- **Lead with 3:** it can meet any moment without anyone reading it, and trying it needs no data decision.
- **Keep 2 as a separate, explicitly approved Lab experiment**, to learn whether being heard changes the experience enough to justify its costs.
- **Keep 1 as the fallback** for people with no moment of their own.
- **Make the next test tiny:** you try a direction by hand, on the same moment, in two minutes, before anything becomes a plan.

---

## Three directions: the first 60 seconds
Each is shown on your moment: *someone seems quiet and distant; you wonder whether you did something wrong; you've been watching their words and behaviour.*

### A. The signs you've collected (your own material, no AI)
- **0–15 s.** You see: *"Since you started wondering, what have you noticed?"* You type a few signs, fast: *short answers · didn't laugh at my joke · said "fine" · left early.* It's a small relief to get the watching out of your head, and you see the weight of the pile.
- **15–35 s.** The signs become cards and gather on one side, under *"If I did something wrong."* That's the case you've been building.
- **35–60 s.** You see: *"Now the same signs, if it had nothing to do with you."* You move each card across only if it could fit there: *short answers*, a busy week; *left early*, tired. Most of them go. The pile you built doesn't stay where you built it.
- **What happens:** your own evidence stops pointing, and it happens by your own hand.
  - **Next:** "Is there anything you could notice that would fit only one side?" Usually there isn't, except asking.
  - **A card that won't move is fine:** it may be real information.
- **Grounding:**
  - a sign informs only if it fits one explanation better than another (already in our evidence list);
  - watching an ambiguous person yields more ambiguous signs, read through the hunch (to check before any on-screen use).
- **CS3, not CS1:** the question is what the signs can tell you, not what the situation means.
- **Risk:** moving cards could become a sorting chore.

### B. The sealed hunch (time does the work)
- **0–20 s.** You see: *"What do you think is going on?"* You write one line: *I did something that annoyed them.* Naming it is a small relief.
- **20–40 s.** You see: *"When will you probably know more?"* You tap: *in a few days.* The question now has a horizon.
- **40–60 s.** Your line folds into an envelope with a date: *"We'll open this on Thursday. Until then, you don't have to keep it in your head."* You seal it, and you've set something down: the watching has somewhere to go.
- **What happens later:** on Thursday the envelope opens, and you're asked *"What happened?"* You compare it with your hunch. Over several envelopes, you see your own track record, whatever it is. Sometimes it says you were right.
- **Grounding** (to check): comparing predictions with outcomes; parking a worry until a set time.
- **Needs decisions:**
  - keeping a person's words across days (today we save none);
  - a reminder.
- **Risk:** the payoff comes later. In the first minute, the only thing that happens is the sealing.

### C. Heard back (Gemini, only after the data-policy decision)
- **0–20 s.** You see: *"Tell it the way you'd tell a friend."* You type: *A colleague has been quiet with me for days. I keep wondering if I did something. I've been watching how they talk to me, looking for hints.*
- **20–40 s.** A few seconds later, a short reply in your own terms: *"You've been in watch-mode, reading their tone and words for a sign. So far, has the watching told you anything, or mostly given you more to wonder about?"* You feel caught accurately: it heard the part that mattered.
- **40–60 s.** You answer: *More to wonder about.* It replies: *"Then the answer might not be in the watching. Where could it actually come from?"* It's an opening, not a lecture.
- **What happens:** your stance is noticed and reflected back, so you recognise your own pattern in your own words.
- **Grounding:** reflective listening; insight the person produces rather than being told.
- **Risks:**
  - privacy and policy (above);
  - the model must never say what the other person feels or give advice;
  - cost per run;
  - it may feel like a chatbot, or invite leaning on it.

### The test: does something happen to the person?
- **A:** you watch your own evidence move.
- **B:** you set the worry down with a date, and later find out.
- **C:** you're heard, and you see your pattern.

None of them starts with a classification screen or a design word.
