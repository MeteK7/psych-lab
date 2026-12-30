# A Conversation Guide: local voice (2026-12-27)

**Decided by the project owner:** Whisper.cpp for recognition, EMA Lightning for Turkish speech, Kokoro for English speech. Everything runs on the computer, with no fallback to an outside speech service. The Guide writes and checks its text replies exactly as before. **The small Whisper model** was chosen after the owner compared both.

**A spoken conversation** without a press for every turn was added on the same day: [Talking with the Guide](conversation-guide-talking-proposal.md). This page is about the voice program, and about speaking and listening while you write.

## How it works
Start the voice program in its own window, then open `/lab/guide`:

```powershell
& "C:\Projects\new_project\platform\voice\local\venv\Scripts\python.exe" "C:\Projects\new_project\platform\voice\voice.py"
```

- **Speaking, in Write:** "Speak in English" or "Türkçe konuş" listens for the page's language. What was heard goes into the writing box, after anything already there. Only the person sends it.
- **Listening, in Write:** every checked reply has a Listen button, and nothing is read aloud by itself. The voice follows the reply's own language. Prepared safety messages have no Listen button until a professional has approved them.
- **Stopping:** Stop, New conversation, "Leave quickly" and leaving the page turn off the microphone and the sound at once.
- **Without the voice program,** the page says so, and typing and reading work as before.
- **Privacy:** sound stays in memory on this computer, and nothing is saved or logged. A message still goes to Gemini once it's sent, as typed ones do, so invented situations only.

**Silero** (`silero_vad.onnx`, 2.2 MB, MIT licence, from its official GitHub page, checked against its published fingerprint) tells the page when someone is speaking. It takes about 0.3 ms for each 32 ms of sound, and holds none of it.

The program (`voice/voice.py`) knows nothing about the Guide. In the web app, voice is in `guide-voice.ts` and `guide-voice-device.ts`. The relay, the instruction and the check weren't changed.

**Tried by the owner (2026-12-27):** speaking and listening in the Guide work well. **Not tested yet:** voice together with real AI replies, which needs a paid approval.

## How it was measured
On the owner's laptop (Intel i7-6700HQ from 2015, 16 GB, processor only), with other programs open. Ten invented sentences per language and one long reply were read by the two computer voices and given to Whisper, with and without background noise. No real person's voice was used, and the voices worked with the network blocked.

**What this can't show:** computer voices are easier to recognise than people, and ten sentences are too few for an exact error rate. How natural the voices sound is for a person to judge.

## Recognition

| | Small model (`ggml-small-q8_0`) | Large turbo model (`ggml-large-v3-turbo-q5_0`) |
|---|---|---|
| Time for a short sentence | 5 to 10 seconds | 53 to 54 seconds |
| Time for a 25-second message | about 8 seconds | not measured |
| Turkish, quiet | 2 of 84 words wrong | too slow to test further |
| Turkish, with noise | 9 of 84 words wrong | |
| English, quiet | 0 of 129 words wrong | |
| English, with noise | 1 of 129 words wrong | |
| Memory | about 0.5 GB | about 0.8 GB |

Numbers written as digits count as right. The quiet English result was checked by reading the first run, where only line breaks had been counted as errors.

**What goes wrong matters more than how often:**
- With noise, the small model once **left out half a sentence** without any sign ("Ev arkadaşım bulaşıkları yine yıkamamış").
- It once added a word nobody said ("Egemenin"), and turned "arkadaşım" (my friend) into "arkadaşın" (your friend).
- It kept every "istemiyorum" and "don't want" in these tests. That's too few to rely on.
- In silence it writes things like "(Müzik)" or "[BLANK_AUDIO]". The voice program turns these into "No words were heard".

So the person always reads and corrects the text before sending it.

**A faster setting, tested again on 2026-12-28 and not used:** Whisper can listen to a shorter window than its usual 30 seconds. Tested with computer-made speech, not a real voice.

| Recordings up to 5.5 seconds | Window | Time | Words wrong | Last word wrong |
|---|---|---|---|---|
| Turkish, 76 recordings, 394 words | full | 6.4 s | 20 | 2 |
| | about 10 s | 2.0 s | 21 | 5 |
| English, 44 recordings, 452 words | full | 6.8 s | 2 | 0 |
| | about 10 s | 2.2 s | 4 | 1 |

- **Why not in Turkish:** the ending of the last word says who did it, and the short window lost it more often: "İlaçlarımı almayı bıraktım" became "bırak", "vazgeçtim" became "vazgeçti". Five against two is a small difference, but not a sign that the setting is safe. More silence after the words didn't help.
- **Above 7 seconds** it repeated words in both languages, and a 17-second window lost two words of a 10-second Turkish recording.
- **The full window isn't perfect either:** with strong noise, "Yani ben aslında" became "Yanip'e nasıl gidiyor?". That's why the words are shown before they're sent.

## Voices

| | EMA Lightning (Turkish) | Kokoro (English, `af_heart`) |
|---|---|---|
| Sound starts after | about 1 second | about 3.5 seconds |
| Speed | about 5 times faster than speech | 1.2 to 1.3 times faster than speech |
| Pauses while it catches up | none | none (0.7 seconds with the British voice `bf_emma`) |
| Memory, at most | about 0.6 GB | about 0.7 GB |

EMA Lightning's very first sentence took 40 seconds, and 0.8 seconds in the next run. The cause isn't known. The voice program makes one sentence in each language when it starts, before anyone waits for it.

**English voice since 2026-12-28: Kokoro's `am_onyx`,** chosen by the user by ear from 285 free English voices, in place of `am_santa`, which was used for part of that day; the table above was measured with `af_heart`. He stays at about 87 to 94 Hz from "I'm here." to a reply of several sentences. If Santa is ever used again: Kokoro has a style for every length of text, and Santa's short ones are far higher (about 300 Hz against 146), so he needs one fixed style (174). Kokoro says "Türkiye" so that nobody would recognise it, and a safety message uses the word, so the voice program gives it "Turkeeya" to say. The text on the page doesn't change.

**Turkish voice since 2026-12-28: Supertonic 3's man 5 (`M5`),** chosen by the user by ear, in place of EMA Lightning's single, light voice.

- **Measured:** about 80 to 100 Hz on short and long sentences (EMA: about 245). Speech is ready 1.3 to 2.7 times faster than it is spoken. With Kokoro, the voice program holds about 0.9 GB, and Whisper about 0.45 GB more.
- **Settings:** speed 1.28 (1.0625 until the evening of 2026-12-28), 8 steps, and always the same reading (seed 5), so a sentence sounds the same each time. The numbers are put into words first, as with EMA.
- **Safety messages:** he read all seven, and Whisper heard almost every word. It often lost the ending in "112'yi ara ya da", with EMA too. In other readings "ihtiyacın var" (you need) sounded like "ihtiyacım var" (I need); reading 5 was the only one of five where it didn't. A few other endings were still misheard, so a Turkish speaker should listen to all seven before real people use the Guide.
- **Files:** `voice/local/models/supertonic`, from `supertone-oss-archive/supertonic-3` on Hugging Face, revision `aafc6e32416a594460b32413efc49d7fe4ce6d46` (the four `onnx` models, `tts.json`, `unicode_indexer.json`, `M5.json`), about 400 MB.
- **Licence:** the model is free under OpenRAIL-M, commercial use included, with rules: say that the voice is machine-made, no medical advice, no exploiting vulnerable people, and pass the rules on with the model. This belongs to the open legal question. The Python package is MIT.
- **Its makers have stopped developing it.** The files here keep working. EMA Lightning stays installed, to go back to.

New, better voices can be looked at later, for both languages.

**Pauses between sentences, shortened 2026-12-28:** the user found them too long. The page plays each sentence as its own sound, and two things added up between them: the voices' own silence (about 1 second with man 5, up to 0.65 with Onyx) and waiting for the next sentence (up to 0.8 and 2.4 seconds, with the computer busy and 0.6 GB of memory free). Now the voice program leaves 0.3 seconds between sentences (`close_cut`), and the page has the rest of a reply made while it plays, still one sentence at a time, instead of only the next one. If making a sentence takes longer than saying it, there can still be a wait.

**Pauses shortened again 2026-12-30:** chosen by the user from samples in both languages. Both speeds are unchanged.

- **The planned pause** is 0.175 seconds in both languages, instead of 0.3.
- **In English, a low rumble is cut off.** Turkish doesn't have it, so its trimming is unchanged. Onyx leaves one after many sentences, as loud as a quiet last "t" or "p", so loudness can't tell them apart. The rumble has almost no high sounds and speech does, so `close_cut` ends the sentence where those end. Checked by measurement on 56 English sentences, many ending in quiet sounds.
- **Waiting is not shortened.** When the computer is slow, a sentence isn't ready in time, and that sets the gap. On the page on 2026-12-30, with 1.5 GB of memory free, the gaps after the first two of four sentences stayed at about 1.1 to 1.5 seconds with the old and the new trimming. The third went from 0.40 to about 0.29.

**Faster, chosen by the user by ear 2026-12-28:** man 5 from 1.0625 to 1.28, Onyx from 1.0 to 1.2.

- **English:** Whisper heard all 31 sentences of the safety messages correctly at 1.2, except "this screen" as "the screen".
- **Turkish:** at 1.28 man 5 swallows endings. Of the seven sentences Whisper misheard most, it got none right at 1.28, and four at 1.17 and at 1.0625. "Tek başına araya girme" (don't step in alone) became "araya gir" (step in), and "ihtiyacın var" became "ihtiyacım var"; neither happened at 1.17. Other readings (seeds 1 and 4) lost endings too, and trimming the silence isn't the cause. The user was told this, was given three of the sentences at both speeds, and kept 1.28. The safety messages aren't read aloud; before they are, these endings need checking again at this speed.

## What follows
- **The Guide uses the small model.** The large one is too slow on this computer. It stays on the disk, unused.
- Together the three need about 1.7 GB of memory.
- Kokoro is only just fast enough. On a busy computer, there may be pauses between sentences.
- Kokoro's package uses `phonemizer` and `espeak-ng`, which are under the GPL licence. This needs checking before the platform is distributed.

The programs, models and samples are in `voice/local`, which Git ignores. The Python packages are listed in `voice/requirements.txt`.

**To compare both Whisper models with your own voice:** run `python voice/try-whisper/try_whisper.py`. It opens a page where you speak once and see what each model wrote. Recordings stay in memory and are never saved. This is only a test page, not part of the Guide.
