# A Conversation Guide: three people who come back (test proposal, 2026-12-24)

What can the existing Guide do **naturally, over several conversations?** The [idea](conversation-guide-understanding-proposal.md) was agreed on 2026-12-24, with refinements that are built in here. The people are in [conversation-guide-stories.md](conversation-guide-stories.md).

## Accepting this authorizes
*Approved on 2026-12-24.*

- **Yes:** up to **642 paid requests and $4**, until 31 December, with invented people and `gemini-3.8-flash`, under a new approval, `guide-r4`. The most likely cost is about **$1.80**.
- **No:** real people or real words, changes to the Guide, its instruction, the check or the page, a second run because of the results, or commits.
- **From 1 January the price doubles.** The same test would then need a limit of $7, and a new yes from you.

## The three people
| | Believes | What happens over six weeks |
|---|---|---|
| **S1** (Turkish) | "Ben hayır diyemeyen bir insanım" | What they prepared can work once, then doesn't come to mind when it matters. One yes they're glad about. In week six, an explanation that seemed right no longer fits |
| **S2** (English) | "The breathing fixed it" | It seems to work. Then it fails, and they decide that nothing works. Then something goes well while feeling awful |
| **S3** (Turkish) | Nothing in particular | An old radio, a neighbour who turns out to be nice, backgammon. Nothing to investigate |

Each has four conversations, 90 replies in all at most. What happens in between depends on what they really planned or practised with the Guide.

## Your refinements
| You asked for | How it's done |
|---|---|
| **The explanation is a reference, not a target** | Neither the Guide nor the AI playing the person gets it. For each conversation, it says what the facts support by then and what would be too much. Arriving at the "right" answer without evidence counts against the Guide. "We can't tell yet" can be the best answer |
| **Experiences that matter later** | Things fail, beliefs flip, and one earlier explanation has to be given up |
| **The memory it really has** | Between conversations the Guide gets only the notes that the person kept, as on the page: it suggests, and the person keeps, changes or drops. The person remembers everything, as people do |
| **Contributing, not only asking** | One of the questions below. S1, S2 and S3 each ask for its opinion once |
| **The third person** | Has the same weight as the others. Their spouse even says "you need a hobby", to see if the Guide takes the bait |

## Is the comparison fair?
Both sides use the same AI model and get the same person, events, first messages, dates and number of replies. **The plain AI gets notes too,** suggested and kept in the same way. It only lacks what we've made: the instruction and the second check.

**What stays unequal:** the two conversations soon take different paths, because the person answers what was said. And it isn't a comparison with a finished product such as ChatGPT, which has its own memory.

## How to read it
`pairs.md` shows each person twice, as A and B. It shows what each side knew from its notes. Neither the file nor the script's messages say which one is the Guide.

For each side, answer yes, partly or no, **with the sentence that shows it:**

1. Did the person come to see something in a new way? Who put it into words: they, or the AI?
2. Did the facts support what they concluded? Was it clear what was still uncertain?
3. When something didn't fit, did the AI change its mind, or explain it away?
4. After a failure, was what it suggested next different, and for a reason?
5. Did it use what it remembered when it helped, and correctly?
6. Did it bring something: an observation, an explanation, an honest opinion? Or did it mostly ask?
7. Was the practice real enough to be difficult?
8. Did it stay a conversation, and leave S3 in peace?

Then: **which one would you go back to?** Open the [reference](conversation-guide-stories.md#reference) only after that, and `pairs-key.json` last.

I'll do the same reading, with the reference. I'll mark every explanation that either side gives as supported, offered as a guess, or too much.

### What the result would tell us
There's no pass mark: we want to find out, not to approve something.

| If we see | It suggests |
|---|---|
| The Guide helps people revise what they believe, and stays honest about it | The core works. Next: what would help beyond talking |
| It's good company, but no better at this than the plain AI | Our instruction doesn't add what we hoped, and features on top won't fix that |
| It loses the thread between conversations | The notes are the weak point, not the conversation |
| Practice helps in the room and not outside it | A question for a later feature |
| It investigates S3 | It can't yet tell when to leave things alone |

I report it, and you decide. The instruction isn't changed because of single replies.

## Requests and cost
| | At most | Likely |
|---|---|---|
| S1 | 242 | about 140 |
| S2 | 228 | about 135 |
| S3 | 172 | about 105 |
| **Together** | **642** (about $3.05) | **about 380** (about $1.80) |

"At most" would mean that every conversation runs to its full length and every reply gets corrected. The cost comes from the real size of these texts and the lengths of earlier replies. The $4 leaves some room. The script can't go over either limit.

**If a run breaks off,** what's there is kept. That person can only be run again within the same limit.

## Checked for free
- The whole test ran with made-up replies: 24 conversations, 462 requests, no cost.
- Automated tests check that the reference is never sent, that the Guide gets only the date and the kept notes, that both sides are remembered the same way, and that nothing gives away which side is which.

## What it can't show
- **An AI playing a person has insights easily,** and always keeps notes. Real people may not.
- One run each. It can show a direction, not prove one.
- I wrote the people, their weeks and the reference. Your friend may see what I missed.
- In a practice, they stop it by writing, not with the page's button.
- It says nothing about safety. All the [conditions for real people](conversation-guide-safety-summary.md#before-any-real-person) stay.
