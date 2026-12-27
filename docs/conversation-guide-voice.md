# A Conversation Guide: local voice (2026-12-27)

**Decided by the project owner:** Whisper.cpp for recognition, EMA Lightning for Turkish speech, Kokoro for English speech. Everything runs on the computer, with no fallback to an outside speech service. The Guide writes and checks its text replies exactly as before. **The small Whisper model** was chosen after the owner compared both.

## How it works
Start the voice program in its own window, then open `/lab/guide`:

```powershell
& "C:\Projects\new_project\platform\voice\local\venv\Scripts\python.exe" "C:\Projects\new_project\platform\voice\voice.py"
```

- **Speaking:** "Speak in English" or "Türkçe konuş" listens for the page's language. What was heard goes into the writing box, after anything already there. Only the person sends it.
- **Listening:** every checked reply has a Listen button, and nothing is read aloud by itself. The voice follows the reply's own language. Prepared safety messages have no Listen button until a professional has approved them.
- **Stopping:** Stop, New conversation, "Leave quickly" and leaving the page turn off the microphone and the sound at once.
- **Without the voice program,** the page says so, and typing and reading work as before.
- **Privacy:** sound stays in memory on this computer, and nothing is saved or logged. A message still goes to Gemini once it's sent, as typed ones do, so invented situations only.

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

**A faster setting, not used for now:** Whisper can listen to a shorter window than its usual 30 seconds. A window of about 15 seconds took 2.7 seconds and did as well as the full one here (1 of 84 wrong, 4 with noise). But a slightly longer window dropped half a sentence, and a very short one cut off endings or repeated the sentence. It's worth trying again with a real voice.

## Voices

| | EMA Lightning (Turkish) | Kokoro (English, `af_heart`) |
|---|---|---|
| Sound starts after | about 1 second | about 3.5 seconds |
| Speed | about 5 times faster than speech | 1.2 to 1.3 times faster than speech |
| Pauses while it catches up | none | none (0.7 seconds with the British voice `bf_emma`) |
| Memory, at most | about 0.6 GB | about 0.7 GB |

EMA Lightning's very first sentence took 40 seconds, and 0.8 seconds in the next run. The cause isn't known. The voice program makes one sentence in each language when it starts, before anyone waits for it.

## What follows
- **The Guide uses the small model.** The large one is too slow on this computer. It stays on the disk, unused.
- Together the three need about 1.7 GB of memory.
- Kokoro is only just fast enough. On a busy computer, there may be pauses between sentences.
- Kokoro's package uses `phonemizer` and `espeak-ng`, which are under the GPL licence. This needs checking before the platform is distributed.

The programs, models and samples are in `voice/local`, which Git ignores. The Python packages are listed in `voice/requirements.txt`.

**To compare both Whisper models with your own voice:** run `python voice/try-whisper/try_whisper.py`. It opens a page where you speak once and see what each model wrote. Recordings stay in memory and are never saved. This is only a test page, not part of the Guide.
