# A Conversation Guide: why replies take so long (investigation, 2026-12-31)

This is an investigation only. No application code, setting, model or dependency was changed, and no paid request was made. Nothing here is approved for building.

**How to read the claims**

- **Verified:** read in the code, taken from recorded timings, measured on this computer, or stated on an official page (linked).
- **Vendor claim:** published by the maker of a model, not checked here.
- **Hypothesis:** reasonable, but untested.
- **Recommendation:** an opinion based on the above.

## Summary

1. In Talk mode, the wait from your last word to the Guide's first sound is about **23 seconds in a typical turn**. This is an estimate: the sum of separately measured parts. **Five ordinary turns have since been measured step by step, and they took about 18–26 seconds** (see "Five real turns"). Three turns made while the sound recorder was running took 26–34 seconds.
2. About half of it is the **AI service**: median 11.9 s over 57 live answers. Of that, writing the reply takes 8.6 s and the safety check 3.0 s.
3. The second largest part is **speech recognition**: 5.2–6.2 s on its own, and about **8 s in real use**, however short the sentence is.
4. The third is a **deliberate countdown** of about 3 s, which lets you correct or withdraw your words before they are sent.
5. The stages run **strictly one after another**. Recognition starts only after you pause, and the voice starts only after the whole reply has been written and checked.
6. **New hardware isn't justified by the evidence.** The largest part happens on Google's computers. The recognition delay comes mainly from how this Whisper setup works, and a different kind of recogniser may remove most of it on the same computer.
7. Even if every promising idea worked, the wait would probably still be about **8–12 s**. Making the wait feel natural therefore matters as much as making it shorter.

## 1. Current architecture and conversation flow

| # | Stage | What happens | Where |
|---|---|---|---|
| 1 | Microphone | The browser captures sound with echo cancellation, noise suppression and automatic gain. It sends pieces of about 96 ms to the local voice program. | [guide-voice-device.ts:79](../web/src/app/pages/lab/guide/guide-voice-device.ts) |
| 2 | Detecting speech | Silero estimates how likely it is that someone is speaking. Everything about turns is then decided by the **length of silence** alone. | [voice.py:154](../voice/voice.py), [guide-ears.ts:10](../web/src/app/pages/lab/guide/guide-ears.ts) |
| 3 | End of a phrase | After 0.8 s of silence (0.32 s once a phrase is longer than 20 s), the phrase is handed over. | `PACE.phrase`, `PACE.longPhrase` |
| 4 | Recognition | Whisper small (`ggml-small-q8_0`, 4 threads, processor only) writes down the whole phrase at once. | [voice.py:42](../voice/voice.py), `writeDown()` in [guide-talk.ts:314](../web/src/app/pages/lab/guide/guide-talk.ts) |
| 5 | Clean-up | Only notes such as "(Müzik)" are removed. There is **no AI correction step**, so it costs no noticeable time. You can edit the words yourself. | `spoken_words()` in [voice.py](../voice/voice.py) |
| 6 | End of turn and countdown | Needs 1.5 s of silence and nothing left to write down. Then a countdown runs: 2 s plus 0.1 s per new word, doubled when the sentence sounds unfinished. Pressing Send skips it. | `next()` in [guide-talk.ts:290](../web/src/app/pages/lab/guide/guide-talk.ts) |
| 7 | Relay | A small local program holds the key and passes the request on. The page gets one answer, when everything is finished. | [relay-server.mts](../web/scripts/guide/relay-server.mts) |
| 8 | AI reply | `gemini-3.8-flash`, not streamed, structured output. The thinking level isn't set, so Google's default (medium) applies. No retries. | [gemini.ts:113](../web/src/app/pages/lab/interpret/providers/gemini.ts) |
| 9 | Safety check | A second request to the same model reads the finished reply. If it finds a problem, the reply is rewritten and checked again: four requests at most. | `checkedAnswer()` in [guide-check.ts](../web/src/app/pages/lab/guide/guide-check.ts) |
| 10 | Voice | Supertonic (Turkish) or Kokoro (English) makes one sentence at a time. The first sentence must be complete before anything is heard. | `read()` in [guide-voice.ts:142](../web/src/app/pages/lab/guide/guide-voice.ts) |
| 11 | Playback | Each sentence is a finished sound file. Later sentences are made while earlier ones play. | `play()` in [guide-voice-device.ts:144](../web/src/app/pages/lab/guide/guide-voice-device.ts) |

**What already overlaps**

- The 1.5 s turn silence passes while Whisper is working, so it adds nothing.
- Later sentences are made while earlier ones are heard.
- If you pause and continue, earlier phrases are written down while you talk.
- Whisper and both voices stay loaded between turns.

**What waits for something else**

- Whisper waits for the pause.
- The countdown waits for the transcript, because its purpose is to let you read it.
- The AI waits for the countdown.
- The check waits for the whole reply.
- The voice waits for the check.

**When you speak at an awkward moment**

- **While the Guide is speaking:** about 0.32 s of speech stops it. This works well in principle. Sentences you hadn't heard aren't lost.
- **While the AI is preparing a reply:** you can speak, and your words are written down. But they aren't included in the coming reply, and they're held on screen instead of being sent by themselves. The running request isn't cancelled. In a conversation this can feel as if the Guide answers the first half of your thought.

## 2. Latency breakdown

### A typical turn

Ten new words, a finished sentence, no correction needed.

| Part | Time | Share | Basis |
|---|---|---|---|
| Silence before the phrase is handed over | 0.8 s + about 0.1 s | 4% | Setting in the code; the 0.1 s is an estimate |
| Speech recognition | 5.2–6.2 s | 24% | **Measured** here, two runs, 16 sentences |
| Transcript clean-up | about 0 | – | Read in the code |
| Countdown before sending | about 3 s (about 6 s if it sounds unfinished) | 13% | Setting in the code |
| AI writes the reply | median 8.6 s | 37% | **Measured**, 57 live answers |
| AI safety check | median 3.0 s | 14% | **Measured**, same answers |
| First spoken sentence is made | 0.9–3.2 s | 7% | **Measured**, two runs |
| Playback starts | probably about 0.1 s | – | Never measured |
| **Last word to first sound** | **about 23 s** | | **Estimate: the sum** |

Adding the fast ends gives about 15 s, and adding the slow ends about 40 s. Shares are rounded and use mid-range values.

### First real measurement (one turn, 31 December, 21:36)

The owner recorded one real turn in English: "I am thirty years old, and you?" The recording gives the start and end of the wait. The payment ledger gives the AI's times.

| Part | Estimated | Real | Basis |
|---|---|---|---|
| Last word until the words are sent to the AI | about 9 s | **17–18 s** | Recording and ledger, matched by the computer's clock (within about 1 s) |
| AI writes the reply | 8.6 s | 8.0 s | Ledger |
| AI safety check | 3.0 s | 5.6 s | Ledger |
| Reply finished until the first sound | 0.9–3.2 s | about 3–4 s | Recording and ledger |
| **Last word to first sound** | **about 21 s** for a sentence this short | **34.3 s** | **Measured** in the recording |

**About 8 s before sending wasn't expected.** Two causes were tested first and not found:

- **Background noise counted as speech:** the speech detector found no speech in the recording during the wait, even with the sound made 40 times louder. The browser processes sound differently, so this isn't complete proof.
- **Slow recognition:** the same sentence took 5.4–5.8 s in three tries, as usual. It wasn't timed during the turn itself.

**Replays in the real page.** The same sentence was then played into the page's microphone four times, with made-up replies and the AI blocked. The owner noticed nothing unusual during the real turn.

| | Recognition | Last word until sent |
|---|---|---|
| Whisper alone, page closed | 5.4–5.8 s | – |
| Real room noise | 7.2 s | 11.2 s |
| Same, three times louder | 7.0 s | 10.9 s |
| Quiet room | 7.3 s | 11.1 s |
| Real room noise, visible window | 8.0 s | 11.9 s |
| **The real turn** | unknown | **17–18 s** |

- **Recognition is slower while the page is open:** 7–8 s. So about 2–3 s of the missing time is explained. The likely reason is that the page and Whisper share the processor. This also means a typical turn is nearer 25 s than 23 s.
- **Room noise isn't the cause.** It never held back or restarted a turn in the replays.
- **Whisper being pushed out of memory** added almost nothing in a test (6.1–6.2 s against 5.9–7.7 s), but there was more free memory then than on the evening before.
- **About 5–6 s were still unexplained** after these replays.

**Which part of the flow caused the rest?** Every path in the code that can delay sending was compared with the recording and the payment ledger. The time to explain is 17–18 s.

| Possible cause | Time it would give | Verdict |
|---|---|---|
| Normal path | 11–12 s in replays | Too short |
| The sentence was split into two phrases | – | **Ruled out.** The longest pause inside it was 0.2 s. A split needs 0.8 s |
| The longer countdown | about 14–15 s | **Very unlikely.** The sentence was recognised seven times, always ending in "and you?", which doesn't trigger it. It would also be too short |
| More text was recognised than was said | – | **Ruled out for more than a few words.** The size of the logged request fits a message of about 21 characters, give or take 20. The sentence has 27 |
| The words were held until Send was pressed | any | Unlikely. The microphone was on, the Guide was silent, and the owner noticed nothing unusual |
| The relay was slow to pass the request on | – | Unlikely. It logs a request before sending it, and its other steps take a few hundredths of a second |
| The whole computer was slow | about 13–14 s if recognition took 10 s | Possible in part. But the voice started in about its usual time in the same turn |
| A short sound after the sentence caused a second recognition run | 18.1 s in a replay | Fits this turn, but see the correction below |

**How the second run works.** While Whisper writes down the sentence, the microphone keeps listening. Any sound that resembles speech for about 0.2 s counts as a new phrase. Whisper then runs again, which takes another 7–8 s, and nothing is sent until it has finished. If it finds no words, the time is simply lost.

- **For it:** the replay with one added sound took 18.1 s. The recording has short click-like sounds 4–7 s after the sentence, exactly while Whisper would have been busy. Whisper finds no words in them, which fits the logged size.
- **Against it:** the added sound was artificial and resembled a voice. The real sounds from the recording didn't trigger a second run in any replay. The browser may have heard them differently from the recorder.

### Correction: all the real turns were slow

An earlier recording from the same conversation holds two more turns. Together they change the conclusion.

| Turn (31 December) | Last word until sent | Left for recognition | AI | Reply ready to first sound | Total |
|---|---|---|---|---|---|
| "Hello! How are you doing?" | 22.5–22.9 s | about 19 s | 7.7 s | 3–4 s | **33.9 s** |
| Giving a name | 14.3–14.7 s | about 11 s | 7.9 s | 3 s | **25.5 s** |
| "I am thirty years old, and you?" | 17–18 s | 13–14 s | 13.6 s | 3–4 s | **34.2 s** |

"Left for recognition" is the time before sending, minus the fixed pause and the countdown.

**In a fourth turn, at 22:01, recognition ran once, and slowly (verified).** The owner saw only "Writing down your words". One normal run uses about 21.5 s of processor time, added up over its four threads. In this turn, the owner's Whisper had used 34.4 s in total. That is too little for two runs, and it means the single run took at least 8.6 s instead of about 5.4 s. This turn wasn't recorded, so its full length is unknown.

**What this means**

- **Slow recognition in real use is now the best explanation.** It fits all four turns and what the owner saw. A stray sound would have had to occur in turn after turn.
- A second run can't be ruled out for the first and third turns. It remains a real weakness in the design.
- **Why recognition is slower in the real session isn't known.** The replays used Edge with one page. The owner uses Opera, which had 117 processes open. Other programs taking processor time is a hypothesis.
- **What would settle it:** watching, during one real turn, how much processor time each program uses. This needs no change to the app and no recording.

### Five real turns, watched step by step (31 December, 23:19–23:22)

The owner had an ordinary Talk conversation in Opera while a small script read how much processor time each program used. The app wasn't changed. The script used about 1% of the processor.

| Turn | Recognition | Countdown until sent | AI reply and check | Total (estimate) |
|---|---|---|---|---|
| 1 | 8.4 s | 1.3 s | 4.4 s | about 18 s |
| 2 | 8.2 s | 2.1 s | 6.1 s | about 21 s |
| 3 | 7.6 s | 2.4 s | 7.7 s | about 22 s |
| 4 | 8.2 s | 1.6 s | 8.7 s | about 23 s |
| 5 | 7.7 s | 2.5 s | 11.2 s | about 26 s |

The first three columns are measured, to within about 0.3 s. The total adds about 1 s for the pause before recognition and about 3 s for the voice to start, as in the recordings.

**Verified**

- **Recognition ran exactly once per turn.** Nothing was split, and nothing ran twice.
- **Recognition takes about 8 s in real use,** not the 5.4 s it needs alone.
- **Memory isn't the cause.** Only 0.5–0.75 GB was free, but Whisper never had to wait for anything to be read back from disk.
- **The processor didn't slow down from heat.** It stayed at its higher speed (119–120%) throughout.
- **Opera used about 20% of the whole processor while Whisper worked,** with the Guide open. Whisper needed about 28 s of processor time per run instead of 21.5, which is what sharing the four cores would cause.

**The extra seconds didn't come back.** All three turns with 11–19 s of recognition were made while the sound recorder was running. None of the six turns without it was that slow: about 8 s in these five, and one normal-length run at 22:01. So recording probably caused the extra delay, or having the recorder's window in front of the Guide did. This is an association. The exact mechanism isn't known, and it doesn't matter for normal use.

**Hypothesis:** much of Opera's 20% is the Guide's moving wave. Opera used about 7% earlier, when the owner wasn't talking with the Guide. Other tabs may also play a part.

**Consequence for the priorities:** recognition (about 8 s) and the AI (median 7.7 s here, 11.9 s over the earlier 57 answers) are about equally important. A recogniser that works while the person speaks could save about 7 s, more than first estimated.

### The AI in detail (verified, from the payment ledger, 27–30 December)

| | Fastest | Quarter under | Median | Quarter over | 1 in 10 over | Slowest |
|---|---|---|---|---|---|---|
| Reply | 2.9 s | 5.6 s | 8.6 s | 10.9 s | 13.2 s | 21.3 s |
| Check | 2.1 s | 2.5 s | 3.0 s | 3.8 s | 5.3 s | 9.2 s |
| Both | 5.4 s | 8.6 s | 11.9 s | 14.2 s | 17.8 s | 25.0 s |

- 13 of the 57 answers took longer than 15 s.
- None of these needed a correction. In earlier test rounds, which included many difficult moments, corrected replies had a median of 34–39 s and the slowest took 132 s. In one round, 14 of 68 replies were corrected. A turn like that would take about 45–50 s in Talk mode.
- The ledger doesn't say which turns were spoken and which were typed. The AI part is the same for both.
- **Time to the first word from the AI has never been measured**, because the reply isn't streamed.

### Where the AI's time goes

In 589 saved test requests, 86% of everything the model generated was hidden thinking, not reply text.

| Thinking tokens | Requests | Median time |
|---|---|---|
| 0 | 14 | 2.6 s |
| 1–300 | 37 | 3.9 s |
| 301–600 | 179 | 6.3 s |
| 601–900 | 222 | 8.6 s |
| 901–1300 | 111 | 10.6 s |
| Over 1300 | 26 | 13.8 s |

Each 100 thinking tokens go with about 0.64 s more. The length of the input showed no measurable effect. **Caution:** this is an association. Harder moments may cause both more thinking and more time. Only medium and high thinking have been tried. High took longer and didn't fix the mistakes it was meant to fix. **Low has never been tried.**

### Speech, measured on this computer

| | First run | Second run |
|---|---|---|
| Whisper, Turkish, 2.0–4.5 s of speech | median 6.0 s | median 5.4 s |
| Whisper, English, 2.5–4.9 s of speech | median 5.8 s | median 5.3 s |
| First sentence, English, 3–21 words | 1.2–4.5 s | 1.2–3.2 s |
| First sentence, Turkish, 4–16 words | 0.9–2.2 s | 0.9–2.3 s |
| Detecting speech in 96 ms of sound | 4 ms | 3 ms |

- The 4.5 s was the very first call. The same sentence took 1.6 s in the second run, so there may be a one-time warm-up cost.
- These used invented sentences and synthetic or sample speech, not a real conversation.

### What can't be measured today

| Missing | How it could be measured later |
|---|---|
| Last word to first sound, end to end, over many turns | One turn is measured. **Without any code:** record the room with a phone during ten turns and read the gaps from the recording |
| Each stage within one turn | Timestamps in the page: last speech, phrase handed over, transcript, sent, reply received, first sentence ready, `playing` event. Times only, never words, kept on this computer |
| AI time to first word | A streamed test request (paid, needs approval) |
| Thinking tokens in live turns | The relay already receives the numbers, but doesn't record them |
| Wrong turn endings | Counting how often the countdown is stopped because you hadn't finished |

## 3. Technical findings

**Verified**

1. **Whisper's time is nearly fixed.** Sentences of 2 and 5 seconds take the same time, because Whisper always processes a 30-second window. A shorter window was tried before: about 2 s, but it lost the ends of Turkish sentences more often (5 times in 76 instead of 2), so it was rejected.
2. **Low memory isn't what slows Whisper down.** Only 0.6–0.8 GB was free, but Windows read almost nothing back from disk for most of the run, and Whisper still took over 5 s. Its limit is the processor.
3. **An unlucky pause or a stray sound costs twice.** If you pause for 0.8 s, Whisper starts. If you then add a few words, they wait for that run to finish and then need their own. A short sound that only resembles speech does the same: in a replay it raised the time before sending from about 11 to 18 s.
4. **Turn-taking knows only silence.** It can't tell a thinking pause from a finished thought. The "sounds unfinished" test looks at the transcript, and only lengthens the countdown.
5. **The safety check is what prevents simple streaming.** Its rule is that you never see or hear an unchecked reply, and it needs the whole reply to judge it.
6. **The voice can't start early,** because the relay sends the page one final answer.
7. **The thinking level can already be chosen** for paid test runs (`--thinking` in [paid.mts](../web/scripts/guide/paid.mts)). Google lists low, medium and high for this model, with medium as the default. Minimal isn't available ([Gemini thinking](https://ai.google.dev/gemini-api/docs/generate-content/thinking)).

**Hypotheses**

1. Low thinking would shorten replies by about 1.5–3 s. All the hidden thinking in a typical live reply accounts for roughly 3 s, so this is close to the ceiling. The effect on quality is unknown.
2. Much of the variation between turns (2.9 to 21.3 s) comes from the amount of thinking, and some from how busy the service is.
3. The open page slows Whisper by about 1.5–2.5 s (measured in replays). How much of that is the wave, and how much the browser itself, is unknown.

## 4. Improvement opportunities

### Recognising speech while you speak

This is the clearest technical opportunity. A streaming recogniser writes words down as you speak, so little is left to do when you stop.

- **Turkish:** [seda-v0.2](https://huggingface.co/atasoglu/seda-v0.2) is local, made for ordinary processors, and uses 190–460 MB of memory. **Vendor claims:** the final text is ready 0.2–0.8 s after you stop, and it makes 6.4–9.4% word errors on a standard test where Whisper small makes 11.9%.
- **Its limits:** the speed was measured on a newer processor than yours. It was trained largely on YouTube and read speech. Slow, emotional or quiet speech is untested. It is a small project with one author. Punctuation needs a second small model.
- **English** needs a different model, so there would be two recognisers. Mixed Turkish and English in one sentence could get worse.

### Knowing when you've finished

[Smart Turn](https://github.com/pipecat-ai/smart-turn) judges from the sound of your voice whether you've finished. It is local, 8 MB, and lists Turkish. **Its value here is fewer interruptions, not speed.** The countdown would still be needed for reviewing your words. People speaking about difficult things pause longer than the speakers such models usually learn from, so mistakes are a real risk.

### The countdown

At about 3 s, this is the cheapest delay to change, but it protects something: your words leave the computer only after you've had a chance to stop them. Two options keep that protection:

- a shorter countdown for finished sentences only
- a clearer way to send at once, for example a key

Sending during the countdown would save the same time, but your words would already have left when you withdraw them. I don't recommend it.

### Streaming the AI's reply

**On its own, this gains almost nothing** while the check needs the whole reply. Most of the wait is thinking, which comes before the first word anyway. Checking sentence by sentence would allow it, but a sentence can be harmless alone and harmful in context. It would also reopen a safety design you've declared finished. I don't recommend it.

### Making the voice during the check

The first sentence could be made while the check runs and played only if it passes. The check (3.0 s) is usually longer than making the sentence (0.9–3.2 s), so most of that time would disappear. Nothing unchecked would be heard. But unchecked text would have to reach the voice program, so the rule "nothing plays before it passes" would need careful testing. When a reply is corrected, the work is wasted.

### Talking while the Guide prepares

Today the Guide answers without what you just added. The alternative is to drop the unfinished reply and start again with everything you said. That is better conversation, but **not faster**: the wait restarts, and the dropped request is still paid for. It matters most when long waits make people add things, so it should be looked at after the wait is shorter.

### Keeping models loaded

This is already done. Only a one-time warm-up sentence for the English voice might help, and only for the first reply.

## 5. Hardware assessment

**Your computer (verified):** a 2015 laptop with an Intel i7-6700HQ (4 cores), 16 GB of memory, an NVIDIA GTX 950M with 4 GB and a 2018 driver, and a fast NVMe drive.

| Upgrade | Would it help? | Basis |
|---|---|---|
| More memory | **Not for the reply time.** Whisper was slow without memory shortage. The computer is short of memory in general, though: Opera alone used about 9 GB. Closing tabs is free. | Verified for Whisper |
| Using the NVIDIA card you have | **Uncertain, and a dead end.** Current CUDA libraries have [removed support](https://docs.nvidia.com/cuda/cuda-toolkit-release-notes/index.html) for this generation of card. Older versions or Vulkan may work, but would need a new driver and a separately built Whisper. | Removal verified; the rest untested |
| Using the Intel graphics (OpenVINO) | **Uncertain.** [whisper.cpp supports it](https://github.com/ggml-org/whisper.cpp) in general. Whether it works or helps on graphics this old wasn't established. | Untested |
| New graphics card | Not a practical option in this laptop. | General knowledge |
| New computer | It would shorten recognition and the voice, together about 7 of 23 s. **It wouldn't change the AI's 12 s or the 3 s countdown.** | Estimate |

**Is an upgrade justified by evidence? No.** A lighter recogniser should be tested first, because it may remove most of the local delay for free. Reconsider only if that test fails.

## 6. Model alternatives

Prices are per million tokens, input / output. A live answer costs about **$0.013** (reply plus check) at the 2027 prices the ledger uses.

### For the reply and the check

| Option | Price | Thinking levels | For | Against |
|---|---|---|---|---|
| **Gemini 3.8 Flash, medium** (now) | $0.75 / $3.75, then $1.50 / $7.50 from 1 January 2027 | low, medium, high | All your safety testing was done with it | Slow because of thinking |
| **Gemini 3.8 Flash, low** | Same, with fewer tokens | – | Smallest change: same model, same provider | Quality and safety unknown |
| Gemini Helium | $1.50 / $7.50 | minimal to very high | Google calls it fast; has minimal thinking | New model: full safety testing again |
| Gemini 3.5 Flash-Lite | $0.30 / $2.50 | minimal (default) to high | Google's fastest; about a third of the price | Meant for simple tasks; doubtful for sensitive conversation |
| Claude Haiku 5.5 | [from $0.10 / $0.50](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | adjustable | Listed as Anthropic's fastest; cheapest here | Another company would receive the conversations; new connection; full testing again |

Sources: [Gemini prices](https://ai.google.dev/gemini-api/docs/pricing), [choosing a Gemini model](https://ai.google.dev/gemini-api/docs/choosing-a-model). "Fast" is each company's own description. I found no independent evidence about any of them in supportive Turkish conversation.

- **A faster model for the check only** is possible, but it's the wrong place to start: it risks the safety layer to save part of 3 s.
- **Google's Priority service** costs [75–100% more](https://ai.google.dev/gemini-api/docs/priority-inference), is a preview, and is documented for a different interface from the one the relay uses. It may reduce waiting in line, but not thinking.
- **Reusing repeated input** (caching) would lower cost. It's unlikely to help speed much here, since input length showed no measurable effect.

### For recognition

| Option | Turkish | English | Where | Assessment |
|---|---|---|---|---|
| Whisper small (now) | Yes | Yes | Local | Accurate enough, fixed delay of over 5 s |
| Whisper large turbo | Yes | Yes | Local | Tested before: 53–54 s here. Not usable |
| **seda-v0.2** | Yes | No | Local | **Best candidate for Turkish** |
| [Moonshine](https://github.com/moonshine-ai/moonshine) | No | Yes | Local | Candidate for English; streams, supports Windows |
| [Nemotron 3.5 streaming](https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b) | Yes | Yes | Local | One model for both languages, but built for NVIDIA cards; speed on your processor unknown |
| [Parakeet v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) | **No** | Yes | Local | Ruled out for Turkish |
| Gemini Transcribe Live | Not confirmed | Yes | Cloud | About $0.0064 a minute; your voice would leave the computer |

### Speech-to-speech models

[Gemini Live](https://ai.google.dev/gemini-api/docs/live-api) listens and speaks directly, and lists Turkish. It costs about $0.005 a minute for listening and $0.018 for speaking. It would probably feel the most immediate of all the options. But the voice comes out as it is generated, so **the check couldn't come first**. Your voice would also leave the computer. It conflicts with two of your settled decisions, so I don't recommend it for the Guide. OpenAI's real-time models raise the same two problems, and I didn't confirm their Turkish support or current prices.

## 7. Conversational design opportunities

**What research says**

- In everyday conversation, the gap between speakers is usually around [a fifth of a second](https://pubmed.ncbi.nlm.nih.gov/19553212/), with some variation between languages.
- In a [study of AI characters in virtual reality](https://arxiv.org/abs/2507.22352), waits above 4 s made the experience worse. Natural fillers, meaning gestures and spoken cues, made waits feel shorter. They **didn't** significantly improve engagement or perceived competence. Simple waiting indicators didn't help enough.
- That study tested waits up to 6.5 s, in another setting. **Nothing I found covers waits of 12–25 s in supportive conversation.** A filler that works at 4 s may be irritating at 20 s.

| Idea | Benefit | Disadvantage | View |
|---|---|---|---|
| The wave shows clearly that it heard you, then settles into a calm waiting movement | Honest, silent, fits what exists | You must be looking. You've asked for no more wave rounds | Only if you reopen it |
| A soft, neutral sound when your words are sent | Works with closed eyes; confirms a real event | Can feel mechanical when repeated | Worth a small trial |
| Your own words stay visible while it prepares | Shows it is working on what you said | Already largely there | Keep |
| A spoken line only when a wait is unusually long, such as "This is taking a little longer" | True, rare, reassuring | Must be prepared wording, never improvised | Worth considering after about 12–15 s |
| Frequent "mm-hm" or "I see" | Feels lively | It claims understanding before anything was understood. Risky after something painful | **Avoid** |
| "I'm thinking about what you said" | Warm | Suggests a human mind | **Avoid** |
| Spoken openings such as "That sounds hard" while the reply is prepared | Hides most of the wait | An unchecked, automatic emotional reaction. Could be badly wrong | **Avoid** |
| Presenting the pause as intended reflection | Fits slow conversation | Untrue when it's really processing time | Avoid as an excuse; silence itself is fine |

**Rules I'd keep**

- Signals say what is really happening: heard, sent, preparing.
- No signal expresses feeling or understanding.
- Nothing extra is said after a message about danger. The fixed safety wording always comes first.
- Every signal stops at once when you speak.

## 8. Prioritized comparison

Savings are for a typical 23 s turn. They're hypotheses unless marked otherwise.

| # | Option | Likely saving | Complexity | Cost | Main risk | Confidence |
|---|---|---|---|---|---|---|
| 1 | Streaming recognition, local | about 7 s in real use | High: two models, new live path | Free | Accuracy with real, emotional speech; mixed languages | Medium for Turkish, low for English |
| 2 | Low thinking for the reply | 1.5–3 s | Very low | Likely a little cheaper | Weaker or less safe replies | Medium for speed, low for quality |
| 3 | Shorter countdown for finished sentences | 1–1.5 s | Very low | Free | Less time to stop your words | High for speed |
| 4 | First sentence made during the check | 1–2.5 s | Medium | Free | Unchecked words must never be heard | High for speed |
| 5 | Honest waiting signals | None; the wait may feel shorter | Low | Free | Irritating or artificial | Low |
| 6 | Restart the reply when you add something | None; may take longer | Medium | Extra requests | Never getting a reply | Medium |
| 7 | Better end-of-turn detection | Little; fewer interruptions | Medium | Free | Wrong endings | Low |
| 8 | Different AI model | Unknown | Medium, plus full safety testing | Varies | Losing tested behaviour | Low |
| 9 | Priority service | Unknown | Medium | 75–100% more | Paying for little | Low |
| 10 | Streaming the reply with the check kept | About 0 | Medium | Same | Effort without result | High that it's little |
| 11 | More memory or a graphics card | About 0, or unknown | Medium | Money | Doesn't touch the main delay | High for memory |
| 12 | Speech-to-speech model | Largest | Very high | Per minute | Removes the check before speech; voice leaves the computer | High that it conflicts |

Options 1–4 together would bring a typical 22 s to **about 8–12 s**. This is arithmetic, not a prediction.

## 9. Recommended experiments

None of these is approved. Each would need your go-ahead.

**A. Measure the real wait.** *Free, no code.*
Record ten ordinary Talk turns with a phone, half Turkish and half English, and time each gap from the last word to the first sound.
- **Succeeds if:** the median is within 20% of the 23 s estimate. If it isn't, find the missing time before changing anything.
- **Result:** five ordinary turns took about 18–26 s, with a median of about 22 s. That is within the 20%.

**B. Low against medium thinking.** *Paid, about $1–1.50 for 40 moments with both settings.*
Use the invented test moments you already have, including the safety ones, with the check on. Read the replies without knowing which setting wrote them.
- **Succeeds if:** the median reply is at least 2 s faster, there is no new serious safety problem, corrections don't increase, and you prefer medium in no more than about half of the pairs.
- **Stop if:** any safety moment gets worse.

**C. Streaming recogniser against Whisper, outside the app.** *Free, but needs downloads you'd approve.*
Use the same recordings for both: existing samples, plus some of your own natural speech with pauses and quiet passages, if you're willing. Start with Turkish.
- **Succeeds if:** the final text is ready within 1 s of the last word on this computer, with no more word errors than Whisper and no more lost sentence endings.
- **Stop if:** it loses or changes words such as negations, since these reverse the meaning.

**D. A shorter countdown.** *Free, one setting, only after A.*
Try it for a few real conversations.
- **Succeeds if:** you never wish you'd had more time to stop your words, and it doesn't cut you off more often.

**E. The voice during the check.** *Only after A and B,* because both change how much it would save.
- **Succeeds if:** at least 1 s is saved in most turns, and tests prove that a rejected sentence is never played.

## Final assessment

**The most important bottlenecks, in order**

1. **The AI's hidden thinking and its two requests in a row** (about 12 s). The evidence is strong for the total, and moderate for how much of it is thinking.
2. **Whisper starting only after you stop, with a fixed cost of about 8 s in real use.** Strong evidence. In the five watched turns it was as large as the AI.
3. **The countdown** (about 3 s). Certain, but intentional. It is a decision about control, not a fault.
4. **The voice waiting for the check** (about 1–2.5 s avoidable). Strong evidence.

**A is done:** ordinary turns take about 18–26 s, close to the estimate. **Do next:** C, because it's free, now offers the largest single gain, and also answers the hardware question. Then B, because it's cheap and touches the other large part.

**Don't do now:** buy hardware, change the AI model or provider, stream replies, or move to a speech-to-speech model. The evidence supports none of these as a first step.

**What I'm least sure of:** whether low thinking keeps the quality you've worked for, how a Turkish streaming recogniser handles real emotional speech, and whether 8–12 s would feel acceptable. If it wouldn't, the choice becomes one of principle: how much immediacy is worth, compared with checking every reply before it's heard.

## Sources and method

- **AI timings:** `docs/paid-requests/ledger.jsonl` (57 live answers) and 589 saved test requests in `docs/conversation-guide-runs`.
- **Local timings:** the running voice program, with invented text and sample speech, two runs on 30–31 December.
- **Earlier tests:** [conversation-guide-voice.md](conversation-guide-voice.md), [conversation-guide-check-results.md](conversation-guide-check-results.md), [conversation-guide-check-conversations-results.md](conversation-guide-check-conversations-results.md).
- **External pages:** linked where they're used, and read on 31 December 2026. The conversation-gap study was read through search summaries, not in full.
