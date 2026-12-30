# A Conversation Guide: the finished prototype (2026-12-26)

The conversational foundation is **finished and frozen** as a working prototype for invented people. **It isn't cleared for real people.**

## What it does
At `/lab/guide`, in English and Turkish:
- **An open conversation** with an AI, with no set length, topics or stages.
- **Practice inside the conversation.** It can play someone you need to talk to, and then go back to talking. You can try an answer again, and see your attempts side by side if you like.
- **Notes, if you want them.** They're off at first, and only you save them. Each is marked as something said or that happened, a guess, or a plan.
- **Help and a way to leave quickly,** which work without the AI.
- **A second check** of every reply before you see it.
- **The way to the exercises and back,** added on 2026-12-27 without changing the conversation: [From the Guide to an exercise and back](conversation-guide-exercises.md).
- **Voice, if you want it,** added on 2026-12-27 without changing the conversation: speak a message, and listen to a checked reply. Speech stays on the computer: [local voice](conversation-guide-voice.md).
- **Captions in Talk,** added on 2026-12-30: the Guide's words appear while they're heard, in one of five artistic styles, as plain captions, or not at all. The whole conversation is under Write: [captions](conversation-guide-captions.md).
- **A spoken conversation,** the page's first mode since 2026-12-27: you press once and talk, turn by turn. The conversation and its check are the same: [Talking with the Guide](conversation-guide-talking-proposal.md).
- **The Guide speaks first,** since 2026-12-30, at the owner's request. When the page opens, it says a prepared greeting, in English or Turkish, and asks for the person's name. The AI then briefly asks their age and what they do, one question at a time, and what brings them. All of it is optional, and a concern comes first.
  - **The greeting needs no press; the microphone still does.** It starts about 4 seconds after the page is open, because it's made in one piece to avoid gaps.
  - **Opened by its address or refreshed,** the browser allows no sound until the first click or key. The greeting is on the screen, and is said then.
  - **Someone who starts another conversation, or has notes turned on and saved,** gets a short greeting without the introduction.
  - **Tried once with the real AI and invented people:** it stays brief and accepts a "no", but asks age bluntly and isn't consistent with someone under 18 ([results](conversation-guide-opening-trial.md)). The introduction includes about a minute of waiting.
- **A dark green room with a wave,** since 2026-12-29, to try in real use. It changes how the page looks, not the conversation, its check or its wording. Its open, airy layers take their shape from the sound of your voice or the Guide's, from deep on the left to sharp on the right. Stronger speech opens them wider, they glide without trembling, and in silence they settle and flow slowly. This version was chosen as good enough for now. It adjusts itself to a quiet voice or a noisy room. It draws in while there's time to correct, and is low when the microphone is off. 650 particles drift around it by themselves, whatever is said. It's always dark, only on this page, and stands still for people who ask for less motion. It uses fonts already in Windows (`guide-room.ts`, `guide-hearing.ts`, `guide-wave.ts`).

It runs with instruction draft 12 ([behaviour](conversation-guide-behaviour.md)) and [check 2](conversation-guide-check.md), on `gemini-3.8-flash`.

## What we found
- **It's better than the same AI without our instruction, as a direction.** You chose it blind for all three invented people who came back over several weeks. These were invented people, with one run each, and the Guide was B every time, so the reading order may have played a part.
- **It could question a belief** and suggest something different after a failure.
- **It worked live on the page.** In the trial on 26 December, 11 replies and 2 requests for notes all arrived, after 8 to 19 seconds. Practice, going back to conversation, and saving notes with the new plan label all worked. It took 24 requests and about $0.10.

## Fixed after the trial
- **New replies were hidden during a practice.** The bar with the stop button made the writing area taller, and a short new reply disappeared under it. The page now measures that area and keeps the newest reply above it.
- **The stop button is now filled with colour.** You couldn't find it in the trial. It appeared every time I tried the page with made-up replies, in both languages and at three window sizes, so I couldn't reproduce that or say for certain why it happened.

## Known limits
**Practice**
- The stop button appears only while the AI marks that it's playing someone. It did so in every earlier practice I checked, but if it forgets, there's no button. Writing that you want to stop also works.
- The other person gives in too easily.
- **Not tested with the real AI:** going back to try an answer again, added on 2026-12-26 and checked with made-up replies only. We don't know whether the other person then reacts to the new answer afresh, or whether the Guide always keeps the attempts apart from real events. Both are told to it with a mark.
- Going back stays available after distress that neither the Guide nor the check marks as danger.

**Notes and memory**
- A suggested note can get the wrong label. In the trial, an existing experience with studying was marked as a plan. You can change the label before or after saving.
- **Not tested:** whether the Guide treats a saved plan correctly when you come back on a later day. Before the plan label existed, it once treated a decision as done.

**What it says**
- It sometimes states other people's intentions as fact.
- It can be too sure why something worked or didn't.
- It may give up its opinion too quickly.
- It often puts the insight into words before the person does.
- With someone who keeps refusing help, it repeats itself or lets the subject fade.

**Speed**
- Ordinary replies typically take about 11 seconds. In the conversations about danger, half took 20 or more.

## What frozen means
- **One exception so far:** on 2026-12-30 the owner asked for the opening above, which added "Beginnings" to the instruction (draft 12). The check and the safety rules didn't change.
- **No other changes** to the instruction, the check, or how conversation, notes and help work, and no more test rounds for them.
- **It opens again** only if the professional review asks for it, we try another AI model, or real use shows something.
- **What comes on top stays open:** visual, interactive and experiential capabilities. They're built beside the conversation and don't rewrite it.

## Still required before any real person
From the [safety page](conversation-guide-safety-summary.md#before-any-real-person):
- an independent professional review of the Guide's replies, and approval of the prepared messages
- a verified suicide line for Türkiye
- what the law requires for privacy. The AI provider is decided: the current Gemini service stays (2026-12-27)
- a decision about waiting times
