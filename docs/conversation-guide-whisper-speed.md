# Making Whisper faster in the Conversation Guide (investigation, 2027-01-01)

**What this is:** an investigation and a list of proposed experiments. Nothing in the Guide, its voice program or its settings was changed. Nothing was installed or downloaded, and no paid request was made. All tests used a separate copy of Whisper, started and stopped by the test.

**What needs your decision:** which experiment, if any, comes next. Each one waits for your yes.

**How to read the claims:** *Measured* means measured on this computer today, unless another date is given. *Estimate* means calculated from measurements. *Untested* means it sounds reasonable, but nobody has tried it here.

## In short

1. **Nearly all of Whisper's time goes into one step: listening to a 30-second window, however short your sentence is.** That step takes about 94% of Whisper's own work. Writing the words takes about 5%.
2. **Halving the window to 15 seconds roughly halves the wait.** With your own 20 recordings, the text was ready **3.3 seconds** after your last word, against **6.7 seconds** with today's setup (measured). That includes more processor threads.
3. **It made about as many mistakes as today's setup, and lost no sentence,** in messages up to about 12 seconds. Longer messages would keep the full window.
4. **A 10-second window is faster still (1.7 seconds), but dangerous if used for everything.** When I fitted the window closely to longer messages, whole sentences disappeared, and "anlatmadım" (I didn't tell) once became "anladım" (I understood).
5. **Writing down each phrase while you're still talking also works** in a first test: 1.7 seconds, without lost sentences. It needs more new logic and more testing.
6. **No new hardware and no download are needed** for the recommended next step.

## 1. How it works today

| Step | What happens | Where |
|---|---|---|
| Microphone | The browser takes the sound in pieces of 32 ms, already in the form Whisper needs | [guide-voice-device.ts](../web/src/app/pages/lab/guide/guide-voice-device.ts), `listen()` |
| Detecting speech | A small program (Silero) judges whether each piece is speech | [voice.py](../voice/voice.py), `Ears` |
| End of a phrase | After 0.8 s of silence, the whole phrase is handed over | [guide-ears.ts](../web/src/app/pages/lab/guide/guide-ears.ts), `PACE.phrase` |
| Hand-over | The sound goes through the voice program to Whisper, all on this computer | [guide-talk.ts](../web/src/app/pages/lab/guide/guide-talk.ts), `writeDown()`; `hear()` in voice.py |
| Recognition | Whisper listens to the whole phrase and writes it down | `start_whisper()` in voice.py |
| Sending | Needs 1.5 s of silence and finished text. Then the countdown runs: 2 s plus 0.1 s per new word | `next()` in guide-talk.ts |

**The Whisper setup**

| | Today |
|---|---|
| Program | whisper.cpp, its ready-made Windows version for processors. It uses the fastest instructions this processor has (AVX2) |
| Model | Whisper small, all languages, `ggml-small-q8_0.bin`, 264 MB. "q8_0" means its numbers are stored in 8 bits, which makes it smaller and faster |
| Threads | 4. A thread is a worker; this processor has 4 cores and can run 8 threads |
| Window | Full: 30 seconds. Shorter speech is filled up with silence |
| Graphics card | Not used. This version of the program can't use one |
| Choosing words | The simplest way: one candidate at a time. If a result looks bad, Whisper tries writing again, without listening again |

## 2. Where the 7 to 8 seconds go

One of your recordings (5.5 s of sound), timed by Whisper itself:

| Part | Time | Share |
|---|---|---|
| Preparing the sound | 0.01 s | under 1% |
| **Listening to the 30-second window** | **3.95 s** | **about 94%** |
| Writing the words | 0.25 s | about 5% |

This was with 6 threads. With the Guide's 4 threads, listening took 5.1 s.

**From 5 seconds to 8 in real use**

| | Time | Basis |
|---|---|---|
| Whisper alone, computer quiet | about 5.3 s | Measured |
| With the Guide's page open, wave still | + about 0.4 s | Measured |
| With the wave moving | + about 0.5 s | Measured |
| With Opera busy, as in your real conversations | up to about 8 s in total | Measured 31 December: Opera then used about 20% of the processor |

- **The wave isn't the main problem.** It costs about half a second.
- **Opera is the larger one.** Today it used only 1 to 2% while I tested with the page, and Whisper was faster. In this morning's tests it used 22 to 48%, and single runs took 8 to 17 s.
- **Memory isn't the limit.** This was checked on 31 December.

**Is anything done twice or wasted?**

- **Yes: the silence.** A 3-second sentence is listened to as if it lasted 30 seconds.
- **Yes: time marks.** Whisper also writes down *when* things were said. The Guide never uses this. It costs no noticeable time, but it does cause mistakes (see section 4).
- **Yes: the waiting.** Whisper does nothing during the 0.8 s of silence before the phrase is handed over.
- **No:** listening ran once per recording in every detailed printout I checked, the model stays loaded, and passing the sound between programs takes almost no time.

## 3. What was measured today

### Threads and priority

Priority tells Windows which program goes first when several want the processor.

| Setting | Computer quiet | Guide open, wave moving |
|---|---|---|
| **4 threads (today)** | 5.3 s | 6.3 s |
| 2 threads | 8.4–10.0 s | – |
| 3 threads | 6.2–7.6 s | – |
| 6 threads | 4.4–4.9 s | – |
| 8 threads | 4.0–5.3 s | 4.9 s |
| 4 threads, high priority | 4.8–5.1 s | 5.8 s |
| **6 threads, slightly raised priority** | 4.3 s | 4.9 s |

**So 4 threads isn't the best choice.** Six to eight save about 1 to 1.4 s. They use about a quarter to a half more processor time in total. The speech detector still answered quickly, apart from a single delay of 1.4 s in one run with raised priority. Whether the Guide's voice or Opera suffers wasn't tested.

### Shorter windows, short messages

120 recordings, each up to about 6.6 s including the silence around the words: your 20, 60 computer-made Turkish ones and 40 English ones. All runs here used 6 threads.

| | Time | Your voice: words wrong (of 86) | Made Turkish: words wrong | Turkish: half a sentence lost | English: words wrong (of 391) |
|---|---|---|---|---|---|
| **Full window (today)** | 4.2–4.6 s | 12 | 33 | 3 times | 2 |
| Full, without time marks | 4.1–4.8 s | 11 | 17 | once | 2 |
| 20 s window | 2.7 s | 11 | 25 | once | – |
| 15 s window | 2.0–2.2 s | 11 | 12 | never | 4 |
| 10 s window | 1.4 s | 10 | 14 | never | 6 |
| **10 s, without time marks** | **1.3–1.5 s** | **7** | **12** | **never** | 4 |

- **Endings:** the last word was wrong at most once in any row. No negation was reversed.
- **What still goes wrong with the 10 s window:** "arkadaşım" became "arkadaşın" and "laptopum" became "laptopun". The full window makes the same mistakes. "Meeting" became "müzik", and in English "noisy" became "nizy".
- **An unexpected finding about today's setup:** the full window lost the first half of a sentence three times. "Onu aramadım, aramak da istemiyorum" became "Aramakta istemiyorum". Turning off time marks fixed two of the three.

**How this fits the test of 28 December:** then, the 10 s window lost the last word 5 times in 76 against 2. Today that didn't happen in 80 Turkish recordings. The recordings were different, so the old result still counts: the risk is small, but not zero.

### Shorter windows, longer messages

Your recordings and the English ones, joined into 30 messages of 6 to 22 s.

| | Words wrong (of 627) | Messages with a mistake |
|---|---|---|
| **Full window** | 18 | 9 |
| Full, without time marks | 19 | 10 |
| Window fitted to the length, plus 5 s | 48 | 18 |
| The same, without time marks | 40 | 17 |

**With the fitted window:**

- **Whole sentences disappeared,** such as "Ona kızgın değilim, sadece kırıldım".
- **A negation was lost:** "Kimseye anlatmadım" became "kimseye anladım".
- **Words were repeated or invented,** such as "(Müzik)".
- **English did much better** than Turkish here: only one message got worse.

**A fixed 15-second window did much better.** These are the 22 messages shorter than 13 seconds, all without time marks:

| | Time | Words wrong | Messages with a mistake |
|---|---|---|---|
| Full window | 4.3 s | 15 | 8 |
| **Fixed 15 s** | **2.4 s** | **14** | 7 |
| Fixed 20 s | 3.1 s | 17 | 10 |
| Fitted to the length | 2.0 s | 34 | 14 |

- **Repeated to be sure:** I gave 21 of these messages three versions each, with a little more silence or a little quieter. In these 63 runs, the 15 s window got 44 of 876 words wrong, the full window 37. The difference was small confusions such as "Dün" and "Gün". **No sentence and no negation was lost.** It took 2.6 s against 4.9.
- **Beyond 15 seconds it can't work:** it simply doesn't hear the rest. Messages longer than that lost their end, and two runs took 18 and 37 seconds. So the full window has to take over well before, at about 12 seconds.

**Why a close fit goes wrong:** Whisper learned only from 30-second windows. [Another team saw the same](https://github.com/futo-org/whisper-acft): with a window cut to the length of the speech, the normal small English model went from 2.8% to 79.7% wrong words. Why 15 seconds is so much safer here isn't explained by anything I found. It's an observation, so it needs testing on more real speech.

### Can Whisper tell when it's wrong?

Partly. Whisper gives each word a confidence value. A threshold of 0.5 would have flagged 15 of the 20 recordings with a mistake, but 37 of 120 in total. With the longer messages, the worst losses usually had a very low value somewhere, but the lost "-madım" didn't stand out clearly. **It's useful as a warning sign, not as a guarantee.**

### At real speaking speed

Recordings were played at normal speed with the Guide's rules. "Early" means that Whisper already starts after 0.3 s of silence, and the result is thrown away if you go on. All rows except the first use 6 threads with slightly raised priority, and no time marks.

**Your 20 sentences**

| | Text ready after your last word | 9 in 10 within | Words wrong (of 86) |
|---|---|---|---|
| **Today's setup** | **6.7 s** | 7.7 s | 10 |
| Early start, full window | 4.9 s | 5.6 s | 10 |
| **15 s window** | **3.3 s** | 3.6 s | 10 |
| Early start, 10 s window | 1.7 s | 1.8 s | 8 |
| Phrase by phrase, 10 s window | 2.1 s | – | 8 |

**Two of your sentences with half a second between them** (10 messages)

| | Text ready | Slowest | Words wrong (of 86) |
|---|---|---|---|
| **Today's setup** | **6.7 s** | 7.5 s | 8 |
| Early start, full window | 7.3 s | **11.3 s** | 8 |
| **15 s window** | **3.1 s** | 3.5 s | 9 |
| Early start, 15 s window | 2.7 s | 3.5 s | 9 |
| Early start, fitted window | 2.3 s | 7.7 s | **37** |
| Phrase by phrase, 10 s window | 1.7 s | 1.8 s | 8 |

**With the Guide's page open and the wave moving** (10 sentences): today's setup 6.4 s, early start with the full window 4.5 s, early start with the 10 s window 1.9 s. The 15 s window wasn't tried this way.

- **Starting early can backfire.** When you go on talking, the first run is useless. Whisper does notice that it's no longer wanted, but it only stops after several seconds, and the next run has to wait.
- **Phrase by phrase** means that each short phrase is written down for good after 0.4 s of silence, while you go on talking. In these 10 messages, no sentence was lost.

## 4. Speech while you're still talking: what's possible with Whisper

Whisper isn't built to write while you speak. The known ways around that are:

| Way | How it works | Fits this computer? |
|---|---|---|
| **Repeat and compare** ([Whisper-Streaming](https://arxiv.org/abs/2307.14743)) | Listens again every second or so and keeps the words that stay the same | **No.** Each repetition costs 4 to 5 s here. The makers needed a large graphics card and still had about 3.3 s of delay |
| **Sliding window** ([whisper.cpp's own example](https://github.com/ggml-org/whisper.cpp/tree/master/examples/stream)) | Listens again and again to overlapping pieces | **No,** for the same reason. Each step is a full run, and the joins between pieces can lose or repeat words |
| **Phrase by phrase** | Each phrase is written down once, during your natural pauses | **Yes,** with a short window |
| **Early start** | Begins at the first sign of a pause | **Yes,** but only with a short window, because unneeded runs are then cheap |

**The limit:** someone who talks for 10 seconds without a pause leaves no gap to work in. That message needs the 15 s window, or the full one if it's longer.

## 5. The hardware you have

| Option | Assessment | Needs |
|---|---|---|
| **Processor, better settings** | Works now. About 1 to 1.4 s | Settings only |
| **OpenVINO on the processor** (Intel's engine for models like this) | In [one published comparison](https://github.com/SYSTRAN/faster-whisper#benchmark) on a much newer processor, it made whisper.cpp 16% faster. But that used an uncompressed model, and yours is already compressed. Untested here | A program built with it, plus a 610 MB download |
| **faster-whisper** (another program for the same models) | The compressed version was about 18% faster than uncompressed whisper.cpp in the same comparison. It always fills up to 30 s, so it doesn't solve the main problem | New Python packages and another copy of the model |
| **Intel graphics (HD 530)** | Unknown. It has the needed basic support (Vulkan), but there is no ready-made Windows version, and I found no measurements for graphics this old. It shares the computer's memory and also draws the screen | Building the program ourselves |
| **NVIDIA GTX 950M** | Unknown. A ready-made version exists for CUDA 11.8 (766 MB). It [needs driver 520 or newer](https://docs.nvidia.com/cuda/cuda-toolkit-release-notes/index.html), and yours is from 2018. NVIDIA's newest version has dropped this generation | A new graphics driver, which affects the whole computer |
| **New computer** | Would be faster, but **nothing measured here justifies buying one** | Money |

## 6. All options compared

Time saved is for a typical short message, where the text took 6.7 s with today's setup in today's tests.

| Optimization | Expected benefit | Accuracy | Processor and memory | Complexity | Fits our setup | Confidence | Recommendation |
|---|---|---|---|---|---|---|---|
| **A. 15 s window up to about 12 s of speech, full window beyond** | **About 3.4 s,** together with C and D | About the same as today. English: 4 words wrong of 391 instead of 2 | About 45% less processor time; same memory | **Low:** one setting per message | Very good | Measured outside the Guide | **First** |
| **B. Phrase by phrase, 10 s window** | About 4.6–5 s | Same in the first test. A phrase cut from its context can be misheard | About 30–60% less processor time | Medium: new rules for pauses, and A for longer phrases | Good | Measured, few messages | **Second** |
| **C. Time marks off** | None | **Better:** fewer lost half-sentences | Same | Very low: one line | Very good | Measured | **Yes,** with A |
| **D. 6 threads, slightly raised priority** | 1–1.4 s (included in A) | No change seen | Busier for a shorter time | Very low: settings | Very good | Measured. The effect on the Guide's voice wasn't | **Yes,** with A, after checking the voice |
| **E. Model trained for short windows** ([ACFT](https://github.com/futo-org/whisper-acft)), still Whisper small | About 5 s, perhaps for all lengths | **Unknown for Turkish.** Its makers report no real loss in English | Less processor time; same memory | Low: another model file | Very good: same program | Untested here | **Third,** needs a download |
| **F. Early start, full window** | 1.8 s with D, but **slower** after a pause | No change | Up to more than twice the processor time | Medium | Fair | Measured | **No** |
| **G. Quick text first, full check during the countdown** | About 4–5 s until your words are sent | Same as today: the full window has the last word | More than today | Medium: words on screen may change | Good | Estimate | Keep as the cautious alternative |
| **H. 10 s or closely fitted window for everything** | About 5 s | **Unacceptable** for longer messages | Least | Very low | – | Measured | **No** |
| **I. Stronger compression** (5 bits) | Unknown, possibly slower on this processor | May get worse | Less memory | Low | Good | Untested | Not now: memory isn't the limit |
| **J. Smaller model** (base) | Large | Expected to be clearly worse in Turkish | Less | Low | Good | Untested | **No** |
| **K. OpenVINO or faster-whisper** | Perhaps 15–20% | Should be the same | Same or more memory | Medium to high | Fair | Published, other computers | Only if A, B and E fail |
| **L. Graphics card** | Unknown | Should be the same | Frees the processor | High: new driver or own build | Poor to fair | Untested | Only if A, B and E fail |
| **M. Repeating or sliding windows** | Negative here | Joins can lose words | Far too much | High | Poor | Estimate from measured run times | **No** |
| **N. Wave still while Whisper works** | About 0.5 s | No change | Less | Low | It changes how the wave looks | Measured | Not now: small gain |

**What changes where:** A, C and D are software settings in the voice program. B also needs changes in the page. E, K and L need downloads. Nothing here needs new hardware.

## 7. Risks to accuracy

- **The danger isn't a misspelled word, but a missing sentence.** It looks correct on the screen, and you may not notice. Every future test must count this separately.
- **Negations and endings** (-m/-n, -madım/-dım) have to be checked by reading, not only by counting wrong words.
- **English words in Turkish** ("meeting", "online", "story") are weak in every setting, also today.
- **Quiet and spontaneous speech** is still hardly tested. Your recordings were read aloud, and the quiet ones weren't really quiet.
- **Cutting at pauses** can separate words that belong together, such as in "gittim… yok, gitmedim".

## 8. Proposed experiments, in order

None is approved. All run outside the Guide, and none costs money.

**Experiment 1: the 15-second window with real, free speech.**
- **Compares:** today's setup against A, C and D together.
- **Needs from you:** about three minutes of free, unscripted Turkish with real hesitations and some quiet parts, and about one minute of English. That's what today's recordings lack.
- **Also checks:** whether the Guide's voice stutters with 6 threads, and where exactly the full window should take over. I suggest 12 seconds.
- **Needs no download.**

**Experiment 2: phrase by phrase.**
- The same new recordings, so you record only once. It shows whether the further 1 to 1.5 seconds are worth the extra logic.

**Experiment 3: the model trained for short windows.**
- **What it is:** the same Whisper small, trained further so that it copes with any window length. Its settings file shows that it covers all Whisper languages.
- **Needs your yes for one download:** `small_acft_q8_0.bin` from FUTO's site. It should be about the size of the present model (264 MB); I haven't confirmed that.
- **Open points:** it was trained further with English only, and I found no Turkish results. The licence is given as Apache 2.0 on one page and MIT on another.

**After a success,** a separate plan would describe the change in the Guide, and you'd decide on it.

## 9. How to measure success

Same recordings for every candidate, one at a time, played at normal speed, with the Guide's page open and Opera as you normally use it. Today's setup runs alongside each time, since the computer's load changes during the day.

| Measure | Passes if |
|---|---|
| Time from the last word to the text, short messages | Within 3.5 s in half of the cases, 4.5 s in 9 of 10 |
| The same, messages of 6 to 12 s | At least 2.5 s faster than today's setup |
| Lost sentences or half-sentences | **None** that today's setup doesn't lose |
| Reversed meaning: negations, "my" and "your" | **None** that today's setup gets right |
| Wrong last words | No more than today |
| Wrong words in total, Turkish and English separately | No more than today |
| The Guide's voice and speech detection | No new pauses; the detector answers within 0.3 s |

**Stop at once** if a candidate reverses a meaning that today's setup gets right, and show it to you.

## 10. Recommendation

**Start with experiment 1, the 15-second window.** It has the best evidence, needs no download, and would be the smallest change to the Guide: three settings and one rule about length. Long messages would stay exactly as careful as today.

**What it could mean for a real turn (estimate):** your text would appear about 4 seconds after your last word instead of about 9. A typical turn of 18 to 26 seconds would become about 14 to 21. The AI's time and the countdown wouldn't change.

**Why not go straight to the fastest option?** Phrase by phrase could save another 1 to 1.5 seconds. But it decides for good while you're still thinking, and people talking about difficult things pause a lot. That deserves real recordings first.

**Don't** fit the window closely to the speech, move to a smaller model, or buy hardware.

## Limits of this investigation

- **One real voice,** 20 short sentences read aloud. Everything else is computer-made speech.
- **The longer messages were joined** from short recordings, not spoken in one go.
- **Opera was unusually quiet** during today's later tests, so real times will be somewhat longer.
- **The 15 s window for short messages without time marks** was tested in Turkish, but not in English.
- **Small numbers:** a few mistakes more or less can be chance.
- **Times and accuracy** in the tables of section 3 come from different runs, so compare rows within a table.
- **Some facts come from web pages** read through a helper that sometimes summarises. The OpenVINO support for your graphics and the exact size of the model in experiment 1 weren't confirmed.

## Files and sources

- **Tests and raw results:** `voice/local/whisper-speed` (ignored by Git). Deleting the folder removes everything from today.
- **Earlier reports:** [latency investigation](conversation-guide-latency-investigation.md), [voice](conversation-guide-voice.md), [seda and Whisper compared](conversation-guide-recogniser-test-results.md).
- **Documentation:** [whisper.cpp](https://github.com/ggml-org/whisper.cpp), [its server](https://github.com/ggml-org/whisper.cpp/blob/master/examples/server/server.cpp), [releases](https://github.com/ggml-org/whisper.cpp/releases), [ACFT](https://github.com/futo-org/whisper-acft) and [its small model](https://huggingface.co/futo-org/acft-whisper-small), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [OpenVINO requirements](https://docs.openvino.ai/2026/about-openvino/release-notes-openvino/system-requirements.html), [Intel's converted models](https://huggingface.co/Intel/whisper.cpp-openvino-models), [Whisper-Streaming](https://arxiv.org/abs/2307.14743).
