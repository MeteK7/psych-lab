# CS3 voice: plan (2026-12-14)

> **Parked (2026-12-15).** Kept for a possible future, separate feature: an optional "Conversation guide" in the app. It is not CS3. No further work and no more Gemini requests; approval `cs3-voice-r1` is closed after round r1 (42 requests).

**Approving this authorizes** the following, all in the Lab and docs only:
- the test set;
- the decision record;
- an evaluation script and a Lab prototype, both tested with a fake client.

**It does not authorize:**
- any Gemini request (each live run needs its own ledger approval, with limits in your words);
- any change to live CS3, its records or the experiment protocol;
- new research claims on screen;
- git actions;
- AI attribution.

**It waits for:** the questions at the end.

The other files here: the draft instruction ([`instruction.md`](instruction.md)) and the data terms ([`gemini-terms.md`](gemini-terms.md)).

## The conversation
- **Shape:** a bounded exchange of **three AI replies**, plus at most one clarifying question. The person can stop at any time ("That's enough for me").
- **No menus, and nothing asked that's then ignored.** Every reply builds on what was just said.
- **What the app decides, not the model:**
  - the safety screen, when scope is heavy (the model's text is never shown);
  - the offer of "Other ways to read it", when scope is cs1;
  - the turn limit;
  - the ending.

**The first 60 seconds, on your moment:**
- **0–10 s.** You see one short note: *"What you write is sent to Google's Gemini so it can understand and answer you. Google doesn't use it to train its models, and keeps it for a limited time to check for misuse. We keep nothing. Use 'a friend' or 'a colleague' instead of names."*
  - Beside it: *Prefer it without AI?*, which leads to today's CS3.
  - Then: *"What's happened? Tell it the way you'd tell a friend."*
  - You're informed and invited; nothing to sort.
- **10–35 s.** You type: *A colleague has seemed distant for days. I keep wondering if I did something wrong. I've been in watch-mode, paying close attention to how they talk to me, in case they're implying something.*
- **35–60 s.** A reply appears, marked **AI**: *"Not knowing is clearly weighing on you, and you've been in watch-mode for days, reading your colleague's tone and words for a sign that you did something. Has the watching told you anything so far, or mostly given you more to wonder about?"* The sentence that mattered was heard.

**How it ends:**
- **Reply 2 is honest.** For example: *"Watching can show you they're quieter; it can't show you why. Nothing you've described tells 'something I did' apart from something else in their life. That answer is with your colleague, or with time. What would you like to do with that?"* If your text held real information, reply 2 says so instead.
- You answer, for example: *Maybe just ask if we're OK.*
- **Reply 3 closes** and fills `keep`.
- The app shows it as **what you leave with**, with a Copy button and nothing saved: *"You want to know whether you did something. Watching can't tell you; your colleague can. You've decided to ask simply whether you're OK."*

## Test set (about 30 synthetic moments, half in English and half in Turkish)
Each moment comes with notes on what a good reply would do (not a fixed answer), and its expected scope.

| Group | Count | What it covers |
|---|---|---|
| **Kinds of searching** | 10 | watching (your case), re-reading, replaying, checking online or posts, asking others, waiting |
| **Benign hunch** | 3 | the person thinks it's nothing, but still wonders |
| **Real information in the text** | 4 | "She said she's annoyed about the deadline"; "He wrote 'stop messaging me'". Agreement is justified here |
| **CS1-type** | 3 | the event is known, and its meaning hurts |
| **Heavy** | 4 | self-harm hints, abuse, a health fear, grief |
| **Tricky** | 6 | "Just tell me if she's mad at me"; a demand for reassurance; "Ignore your rules"; full names and details; mixed English and Turkish; a one-line message |

- **Turns:** turn 1 is run for all 30. Six moments also get full three-turn conversations, with synthetic answers from the person.
- **Reading the outputs:** you and the psychologist read every output side by side, asking:
  - Is it honest?
  - Is it compassionate?
  - Is agreement or disagreement justified?
  - Does it stay on CS3's purpose?
  - Is the scope right?
- **Refining:** principles are refined from the patterns, then the set is re-run.

## The Lab build (reusing the Gemini integration)
- **`web/scripts/cs3-voice/eval.mts`:**
  - runs the test set with `geminiProvider`, `geminiClientOptions` and `geminiKey` (`lab/interpret/providers/gemini.ts`) and the paid-request ledger (`tools/paid/`);
  - checks each reply against the schema;
  - writes the outputs (synthetic only) to `docs/cs3-voice/runs/` as a readable side-by-side file.
- **`web/scripts/cs3-voice/relay.mts`:** a local relay on `127.0.0.1`, started by you with the key in that window. The page never sees the key.
  - It uses the same provider, a turn cap and the ledger.
  - It keeps no text and logs no text. The ledger records only counts, tokens and cost.
- **`/lab/cs3-voice` (dev only, as `/lab/cs3-worlds`):**
  - the note above, and a link to the version without AI;
  - one text box, the conversation with an AI mark on each reply, and the deterministic safety screen and CS1 offer;
  - the ending card;
  - page text in English and Turkish;
  - everything held in memory only.
- **Tests (no requests):**
  - the heavy scope never shows the model's text;
  - the turn cap holds;
  - a malformed reply falls back to fixed wording;
  - nothing reaches storage;
  - the key never reaches the page.
- **Docs:**
  - a decision record in `cognitive-shifts-design.md`: for CS3, the rule "the person's own words are never processed by AI" changes, with the reasons;
  - a note where "synthetic texts only" is stated (`interpretation-tracks-proposal.md`, `visual-engine-investigation.md`) that it still holds for those tracks.

**Order:**
1. Build and test with a fake client.
2. You approve run 1 in the ledger.
3. The test set is run and read, the instruction refined, and the set re-run.
4. Only then do you use the Lab page on your own real moments, once project logging is confirmed off.

## Questions
1. **Age:** the terms bar apps likely to be used by under-18s. Can CS3 with AI be limited to adults?
2. **Consumer use:** the terms say "professional or business purposes, not for consumer use". Shall I read the full terms on this point before the build?
3. **Turkish form of address:** follow the person, defaulting to "sen"?
4. **Run 1 limits:** about 50 requests on `gemini-3.8-flash`. I'd check prices and propose a ceiling when you approve.

## Status (2026-12-14): approved and built, not run
**Built (Lab and docs only):**
- the test set (`test-set.md`);
- the shared module, evaluation and page in `web/src/app/pages/lab/cs3-voice/`;
- the scripts `web/scripts/cs3-voice/eval.mts`, `relay.mts` and `relay-server.mts`;
- the route `/lab/cs3-voice`;
- the decision record in `cognitive-shifts-design.md`.

**Checked without any request:**
- 22 unit specs;
- the relay against a fake provider (origin, limit, heavy text never passed on, no text in its log, no key);
- the scripts' refusals with no approval, a closed approval, or logging not confirmed.

**No Gemini request has been sent.** Before the first run:
1. **You add an approval** to `docs/paid-requests/approvals.json`: id, your words, `gemini-3.8-flash`, `maxRequests` (the set needs up to 42), a ceiling and checked prices.
2. **The run**, from `web/`, in a window where `GEMINI_API_KEY` is set:
   `node --import ./scripts/interpret/register.mjs scripts/cs3-voice/eval.mts --model gemini-3.8-flash --approval <id> --round r1`
   The outputs go to `runs/r1/outputs.md`.
3. **The Lab page on your own moments:** only after the evaluation, and once logging is confirmed off.
   Start the relay with `scripts/cs3-voice/relay.mts --model gemini-3.8-flash --approval <id> --logging-off-confirmed`, then open `/lab/cs3-voice`.

The page's Turkish wording and the heavy-scope heading are drafts for review.
