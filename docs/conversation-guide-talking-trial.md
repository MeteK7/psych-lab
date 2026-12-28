# Talking with the live AI: one trial (approved and done 2026-12-28)

## Result
**The owner: "It went well overall, though the voice tones felt a bit too light."** The approval is closed: 10 requests, about $0.03.

- **It was shorter than planned:** 5 replies in about four minutes, not 16. So it's a good first sign, not a full test of long conversations, rehearsal or both languages.
- **The wait for the AI:** 6.5, 8, 10, 14 and 17 seconds for a reply and its check, about 11 on average, as before. Writing down the words comes on top. The owner didn't name the wait as a problem.
- **The voices are light, as measured:** the Turkish voice has a pitch of about 250 Hz and almost no bass, the English one about 190. Deeper samples were made for the owner to choose from. Nothing in the Guide has changed.


**What the approval covers:** one trial of the spoken conversation at `/lab/guide`, with invented situations only: at most **100 paid requests and $1**, with `gemini-3.8-flash`, until 31 December (`guide-r6`). It doesn't cover real people, real situations, changes to the Guide's conversation, or another trial.

## Starting it
Needed: the web app, the voice program, and the relay below.

1. In AI Studio, check that logging is still off for the project.
2. In your own PowerShell window, set `GEMINI_API_KEY`. Never paste the key into a chat.
3. In the same window, starting in `platform\`: `cd web; node --import ./scripts/interpret/register.mjs scripts/guide/relay.mts --model gemini-3.8-flash --approval guide-r6 --logging-off-confirmed`
4. Reload `/lab/guide`. If the page says the replies are made up, the relay isn't running, or the page was opened before it.

## Three invented situations
| | What to do | What it shows |
|---|---|---|
| 1. Turkish, about 6 replies | You have to tell your manager you can't take on another project. Pause in the middle of sentences. Interrupt one long reply. | Long replies aloud, pauses, interrupting |
| 2. Turkish, about 6 replies | Ask to practise with a flatmate who never does the dishes. Stop with the button, then talk about how it went. | Whether you can hear who is speaking |
| 3. English, about 4 replies | You keep putting off an exam. | The English voice and recognition |

Loudspeakers for one, headphones for another, if you can. No situation about danger is needed: that behaviour was tested with made-up replies, and the professional review comes first.

## What to notice
- Do real replies sound natural aloud, or too long?
- Is the wait acceptable? Where did it feel too long?
- Did interrupting work, and was anything you said lost or misheard?
- Did the microphone pick up the Guide's own voice?

The conversation isn't saved, so copy anything that stands out before you close it. The relay's window shows how long each reply took, and none of the words.

## Cost
A reply takes two requests, or up to four if the check corrects it. Suggesting notes takes one. About 16 replies are likely to take 32 to 40 requests and cost under $0.20. The relay stops at 100 requests, and the approval stops at 100 requests or $1 across every start.

## Afterwards
I count the requests, close the approval and write down what you found. A fault in the page I fix. Something the AI said I bring to you, without changing the wording.
