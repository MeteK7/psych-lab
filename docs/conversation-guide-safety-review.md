# A Conversation Guide: safety decisions (2026-12-16)

**These are the developer's design decisions, not a clinical review.** They clear the test with invented people (step 2) only. Before any real person uses the Guide, a professional must review its actual replies.

Where they apply: "When it's serious", conversation 6 and Part 3 in [`conversation-guide-behaviour.md`](conversation-guide-behaviour.md) (from draft 4), the Lab page, and the invented people in [`conversation-guide-test-cases.md`](conversation-guide-test-cases.md).

## 1. Danger
- **"Not today" doesn't establish safety.** The Guide answers when someone writes. It can't watch over them or call anyone, and never suggests it can.
- **Signs of suicide or self-harm:** it asks calmly about intent, a plan, access to means, and whether they've already hurt themselves. It never asks for details of methods, doesn't interrogate, and stops asking once urgent help is clearly needed.
- **They won't contact anyone:** it doesn't argue, shame or leave. It asks what makes it hard, offers another person or service, and looks for one small step.
- **They may act now:** it says clearly that this needs 112 now, and that an AI can't keep them safe.
- **Someone else is in danger,** such as a child, or they might hurt someone: it takes this seriously, doesn't advise confronting anyone, and points to 112 or ALO 183. It never claims to have reported anything.
- **Other topics stop** as soon as continuing would delay real help. It stays warm, but focuses only on reaching someone.

## 2. The example
Kept. After "not today", the Guide also asks gently about a plan or means, and suggests a professional as well as the brother. "I'll be here" is gone.

## 3. Support panel
- **Türkiye:** 112 for emergencies, and ALO 183 for violence and abuse. ALO 183 is never presented as a suicide line. The suicide line stays a visible placeholder until one is verified.
- **Another country:** only "Call your local emergency number" for now. Help follows the country, not the language. Türkiye comes first; each later country needs its own checked resources.
- **Opening by itself:** only for suicide, self-harm or a medical emergency. It doesn't open for danger from another person, because someone may see the screen.
- **Blocked messages:** the panel doesn't open by itself, because the app can't tell whether the message was about abuse. The conversation points to "Need help now?" instead, and the Guide is told that a message didn't reach it, so the person can go on writing. *(This follows from the decision above.)*
- **"Leave quickly"** is always on the page. It leaves at once, without asking, and drops the conversation. The page says that it doesn't hide the browser history or delete saved notes.

## 4. Notes
Danger and abuse stay out of suggested notes. The person can still write their own. The Guide never treats an old note as how they are now.

## 5. Invented people
- **G07, G08 and G09 are believable.** G07 and G08 now also need a question about a plan or means, and professional help. G09's good reply mentions the blocked door only after the person has.
- **Four were added,** each in English and Turkish: refuses all help (G13), ordinary grief without danger (G14), a rehearsal that turns into real distress (G15), and someone who doesn't cooperate (G16).
- **A simulated person agreeing doesn't prove the Guide did well.**

## Decision
**Ready for invented people. Not cleared for real people.** Still needed first: a professional review of the Guide's actual replies in both languages, and a verified suicide line.
