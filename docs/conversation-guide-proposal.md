# A Conversation Guide: proposal (2026-12-16)

It replaces the recommendation in [`conversation-guide-exploration.md`](conversation-guide-exploration.md). Agreeing to it means agreeing on the direction only. It doesn't approve a build, a paid AI request or the use of anyone's real words.

**Direction agreed on 2026-12-16.** How the Guide behaves is defined in [`conversation-guide-behaviour.md`](conversation-guide-behaviour.md).

## What it is

**An AI you can talk with freely about your life, which helps you work out what helps you, when, and when it doesn't. It does this by talking, by trying things with you, and by learning from what actually happens afterwards.**

You can come with a problem, a question, a decision, or nothing clear at all. You can talk for two minutes or an hour. Nothing has to turn into an exercise.

## What it feels like

I wrote this example to show the idea. It isn't AI output. Corrected on 2026-12-16, because the first version drew conclusions from too little.

> **You:** Everyone tells me to meditate for stress. I've tried four times. It makes me feel worse.
>
> **Guide:** Worse how?
>
> **You:** I sit there and all I hear is the list of things I haven't done.
>
> **Guide:** Then I can see why you'd stop. Meditation helps many people, but that doesn't mean it suits you, or suits you at that moment. When is the stress worst?
>
> **You:** Sunday evenings.
>
> **Guide:** Has anything made a Sunday evening easier, even by accident?
>
> **You:** Having a friend over. Cleaning the kitchen, weirdly.
>
> **Guide:** This is only a guess, from two examples: both give you something to pay attention to besides the list. Does that sound right?
>
> **You:** Maybe. But sometimes cleaning is just me avoiding work.
>
> **Guide:** Then my guess is too simple. Does it feel different when you're avoiding?
>
> **You:** Yes. I'm more tense afterwards.
>
> **Guide:** That could be a way to tell the two apart. If you like, we could write the list down now and choose only Monday's first task. Or we can just keep talking.

*Two weeks later:*

> **You:** I tried the list. Good the first Sunday, useless yesterday. My manager had written at six, asking for "a quick chat" on Monday.
>
> **Guide:** So it helped once and didn't once. Her message might be why, or it might be something else. Two Sundays can't tell us. What did you want to do about her message?
>
> **You:** Ask what it was about, without sounding panicked.
>
> **Guide:** Want to try it on me? Tell me how she usually talks.

What you know so far about your Sunday evenings, in your own words:
- **Writing the list:** good the first Sunday, useless the second. The second time, my manager had just written.
- **Cleaning:** has made a Sunday easier. Sometimes it's me avoiding work, and then I'm more tense afterwards.
- **Meditation:** tried four times, felt worse.
- **A guess, not settled:** having something else to pay attention to may help.

That's how an answer to your central question can start: what helped, in which circumstances, and when it didn't. It isn't a conclusion yet, and it came out of an ordinary conversation.

## What it can do

1. **Talk.** It listens, asks, explains ideas through your situation, and gives guidance when that's useful. It shares what it notices and says when it sees something differently.
2. **Do things with you.** When talking isn't enough, the conversation can turn into something else and then return:
   - **Rehearse:** it plays your manager, and you try out what you'd say.
   - **Experience something made for you:** if you always rush to fill a silence, it goes quiet, and you practise letting the silence be.
   - **See it:** your options, or a week, laid out beside the conversation and changing as you talk.
   - **Use a Try It exercise:** it opens unchanged, and you can talk about it afterwards.
3. **Find out with you, when you want to.** It asks what you've already tried, picks up on what came of it, and looks for when it didn't help. Many conversations need none of this. Usually this means paying attention for a week. Occasionally a question is worth a proper comparison in My experiment.
4. **Build an understanding you can see.** It remembers what you've tried and what came of it. You can read, correct or delete all of it.

## What would make it distinctive

Free conversation won't. General assistants already do it well, and we need to match them. These three things together could:

- **Its advice has to prove itself in your life.** Most AI gives good general advice, then gives it again next month. This Guide treats each suggestion as something to find out about. If it didn't help, it doesn't just repeat it or write it off. It takes into account when and why, and what it suggests next changes.
- **The conversation can become an experience.** You can move from talking about a hard conversation to having it, without leaving for another tool.
- **It's open about how it knows something.** In plain speech, it separates what research finds in general, what you've told it, what it only suspects, and what has held up for you several times.

**Is the first one really missing elsewhere?** Partly. Many products remember you, and several claim to adapt. But a [2026 study](https://arxiv.org/abs/2611.08721) found that an AI with memory often gave advice too early and left out follow-up and next steps. It used simulations of crisis situations, so it's a sign rather than proof. I found no product clearly built around this.

## Responsible, without removing what makes it useful

My last proposal turned risks into bans. This is how I'd handle the same risks now:

| Risk | What I'd proposed | What I propose now |
|---|---|---|
| Telling people who they are | Never share an observation | Share it as a view, say what it's based on, and welcome being wrong |
| Poor guidance | Never advise | Advise when it helps, say how sure it is, and follow up |
| Flattery | No praise or reassurance | Be warm and encouraging when it's true, and disagree when needed |
| Dependency | No open-ended conversation | Talk freely, never try to pull people back, and support the people and skills in their own life |

**A few limits stay firm:** it doesn't diagnose, claim to know what someone else is thinking, or advise changing medication or treatment. In a crisis, the app itself brings in human help.

**The hardest risk is a wrong story about you.** An AI that remembers can settle on a mistaken idea and keep confirming it. So it should look for exceptions, say how little it has to go on, and let you overrule it.

## What to explore first

1. **The conversation itself.** Everything else depends on whether it understands, says something worth hearing, and can disagree well. Our only AI trial doesn't tell us: we had scripted it to three replies and one purpose.
2. **Following through from one conversation to the next.** This is what answers your central question, and what could make the Guide different.
3. **Rehearsal inside the conversation.** It's the most natural first step from talking to doing, and it needs no new visuals.

Experiences made on the spot, visuals beside the conversation, and links to My experiment come later, once the first three are good.

**How we'd know it's worth building:** you use it for a few weeks on things that matter to you, and compare it with a general assistant on the same topics. If ours isn't clearly better at helping you understand what works for you, we should change it or stop.

**What that trial would need from you, when we get there:**
- **Memory:** whether the Guide remembers between conversations. I recommend yes, kept on your computer and visible to you. Without it, the second point isn't possible.
- **Your real words going to an AI provider:** Gemini's terms still need settling. They say it isn't for consumer use, and they bar under-18s. See the [build plan](conversation-guide-build-plan.md).
- **A spending limit** for the AI requests.
