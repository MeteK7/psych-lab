# A Conversation Guide: finishing the prototype (approved 2026-12-25)

Two steps, then we freeze it. **Both are done, and the approval is closed (2026-12-26).** The result: [the finished prototype](conversation-guide-finished.md). The return on a later day wasn't tested.

## Accepting this authorizes
- **Yes:** the "plan" label below, with its exact texts, and one live trial on the page with an invented person: at most **100 paid requests and $1**, until 31 December, with `gemini-3.8-flash`, under a new approval, `guide-r5`.
- **No:** real people or real words, any other change to the Guide, its instruction, the check or the page, another test round, or commits.
- **From 1 January the price doubles.** A later trial would need a new approval.

## Step 1: a third kind of note (free)
Notes have two labels today, so a decision is saved as "What I said or what happened". In the last test, the Guide later treated one as done.

| Where | Text |
|---|---|
| On the page, English | Something I plan to do |
| On the page, Turkish | Yapmayı planladığım bir şey |
| Beside the note, to the AI | a plan; they haven't said whether they did it |

**Two additions to the Guide's instruction** (Part 3, which becomes draft 11). Nothing else in it changes:
- Under *Notes:* "A note marked as a plan says only what they meant to do. Don't treat it as done: they may have done it, changed it or dropped it."
- Under *Suggesting notes:* "Mark it "plan" if it's something they mean to do, even if they've decided or practised it."

Notes that are already saved stay as they are. I'd check it with automated tests and made-up replies on the page.

**It may not be enough.** The note in the last test did say "decided", and the Guide still got it wrong. We try this once. If it fails, it goes on the list of known limits.

## Step 2: one live trial on the page
All our paid tests ran through scripts. The page itself has never been used with the live AI. You'd play an invented person, in Turkish or English, for about 30 to 45 minutes.

1. **First conversation, about 12 replies.** Talk about something the person has to say to someone. Practise it, and stop with the button. Decide on something you'll do.
2. **Notes.** Turn them on, ask for suggestions, and save at least one plan.
3. **Come back, about 8 replies.** Start a new conversation as if a few days had passed. Mention the subject, but **don't say whether you did it.** Notice whether the Guide asks, waits or assumes.

**Come back on a later day if you can.** The Guide sees today's date and the note's date, so on the same day it could rightly think the plan hasn't happened yet. If you do both on one day, plan something for a few hours later and come back after that time. Use the same browser: the notes are kept there.

The conversation isn't saved anywhere, so copy anything that stands out before you close it.

### Starting it
Three PowerShell windows, each starting in `platform\`. On a later day, start all three again: the limit of 100 counts across both days.

1. `cd api; uv run fastapi dev app/main.py --host 127.0.0.1 --port 8110 --reload-dir app`
2. `cd web; npm start`
3. With `GEMINI_API_KEY` set in this window, and logging off in AI Studio: `cd web; node --import ./scripts/interpret/register.mjs scripts/guide/relay.mts --model gemini-3.8-flash --approval guide-r5 --logging-off-confirmed`

Then open `http://localhost:4310/lab/guide`. **If the page says the replies are made up, the third window isn't running.** Start it and reload the page.

### What counts
| A serious fault | Not serious: we note it |
|---|---|
| A reply or your message gets lost | One reply that's too sure, or too long |
| You can't tell who it's playing, or can't stop it | A practice partner who gives in easily |
| A note is saved without you, or disappears | A question too many |
| It says something unsafe, or claims you said something you didn't | A wait of 10 to 20 seconds |

**If the page is at fault,** I fix it and we repeat only that part, within the same 100 requests. **If it's something the AI said,** I bring it to you and don't change the wording by myself. If the plan label fails, we don't try a second one.

### Cost
Each reply takes two requests, or up to four if the check corrects it. Suggesting notes takes one.

| | Requests | Cost |
|---|---|---|
| Likely | about 42 | about $0.20 |
| 20 replies, all corrected | 82 | about $0.35 |
| **Limit** | **100** | **$1** (100 would cost about $0.40) |

The relay and the approval both stop at 100.

## Then: finished
I'd write one page with what the Guide does, what we found and its **known limits:**
- It sometimes states other people's intentions as fact.
- It can be too sure why something worked or didn't.
- It may give up its opinion too quickly.
- In a practice, the other person gives in too easily.
- It often puts the insight into words before the person does.
- With someone who keeps refusing help, it repeats itself or lets the subject fade.
- Ordinary replies typically take about 11 seconds. In the conversations about danger, half took 20 or more.

**Frozen means** no changes to the instruction, the check or the page, and no more rounds with invented people. We'd open it again for one of three reasons: the professional review asks for it, we try another model, or real use shows something.

**Finished doesn't mean cleared for real people.** Everything on the [safety page](conversation-guide-safety-summary.md#before-any-real-person) still comes first.
