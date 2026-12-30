# Why the Guide's speech sounds slow between sentences (2026-12-29)

An investigation only. No application code was changed.

**Since then (2026-12-30):** recommendation 1 (English only) and 2 (both languages) are in the voice program ([voice notes](conversation-guide-voice.md)). The "faint breath" below turned out to be a low rumble, and loudness alone, as recommendation 1 suggests, would have cut real endings.

**In short:** the slowness is real, and it has several causes that add up. In English, the largest are in the generated sound and in waiting for the next sentence. The browser doesn't slow the speech down: it plays at normal speed.

| | Cause | Where it comes from | Effect | Certainty |
|---|---|---|---|---|
| A | The next sentence isn't ready after a short first one | App: order of making and playing, with a slow computer | +0.39 to 0.62 s in English, +0.08 to 0.27 s in Turkish, after the first sentence | Confirmed |
| B | A faint breath after the last word defeats our trimming | English engine (Kokoro) and our trimming | up to +0.41 s, in 10 of 20 sentences | Confirmed |
| C | Silence we add on purpose | App: `close_cut` | 0.30 s at every boundary, at any speed | Confirmed |
| D | Every sentence is a new audio element | App: playback | about +0.11 s at every boundary | Confirmed |
| E | The last word is drawn out | English engine | about 1.7 times as long as in mid-sentence | Confirmed for English, not measured for Turkish |
| F | English speed 1.2 really gives about 1.14 | English engine: rounding | the words are slower than the setting says | Effect confirmed, reason very likely |

## 1. How text becomes sound
1. The checked reply is split into sentences after `.`, `?`, `!`, `…` or a new line (`piecesOf`, `web/src/app/pages/lab/guide/guide-voice.ts:13`).
2. The language of the reply chooses the voice (`guide-voice.ts:28`).
3. The page asks for one sentence at a time, each as soon as the one before is made (`guide-voice.ts:134`), from `http://127.0.0.1:8141/say/en` or `/say/tr`.
4. The voice program (`voice/voice.py:105`) makes the whole sentence before it answers. Nothing is streamed.
   - **English:** Kokoro 1.0 through `kokoro-onnx` 0.7.0, voice `am_onyx`, 24 kHz.
   - **Turkish:** Supertonic 3 through `supertonic` 1.3.1, voice `M5`, 8 steps. Numbers are first put into words.
   - Both run on the processor, through ONNX Runtime 1.32. A lock lets only one sentence be made at a time.
5. `close_cut` (`voice.py:69`) cuts the silence at both ends and adds its own.
6. The page plays the WAV in a new `Audio` element and waits for its `ended` event before starting the next (`guide-voice-device.ts:144`, `guide-voice.ts:145`).

The sound that moves the wave is read from the same WAV. It doesn't touch what you hear.

## 2. Speech speed
- **There is no speed setting in the app.** Speed is two fixed numbers: 1.28 for Turkish (`voice.py:112`) and 1.2 for English (`voice.py:116`). A change to them only counts after the voice program is restarted.
- **Speed changes how the sound is generated,** not how it's played. The page never sets a playback rate; measured, it is 1.
- **Our own pause ignores speed.** At higher speeds the words get shorter and the pauses don't, so the pauses stand out more.

**English doesn't follow the setting evenly** (10 sentences, words only):

| Asked for | 1.1 | **1.2 (now)** | 1.3 | 1.4 | 1.5 |
|---|---|---|---|---|---|
| Really faster | 1.07 | **1.14** | 1.23 | 1.42 | 1.51 |

The likely reason: Kokoro divides each sound's length by the speed, then rounds it to whole steps of 25 ms, with one step as the least. Most sounds last one or two steps, so small speed changes often round back to the same length. The rounding is in the model; that it explains the whole difference is a conclusion, not a measurement.

**Turkish follows it well overall:** 1.28 gave 1.29 over 14 sentences. A very short sentence doesn't get faster ("Anlıyorum." lasts about 0.55 s at 1.0, 1.28 and 1.5), and from 1.6 on that sentence came out **completely silent**.

**Short English sentences are spoken more slowly:** 9 sounds a second in "Yes." and "I see.", against 16 to 18 in long ones. Each sentence is made alone, so the voice doesn't know that more is coming.

## 3. Between two sentences
Measured on the real page, with the real voice program and a made-up reply of four sentences. The sound the page really played was recorded.

| Boundary | English, silence | Turkish, silence |
|---|---|---|
| After "I see." / "Anlıyorum." | **0.82 and 1.01 s** | **0.71 s** |
| After sentence 2 | **about 0.72 s** (0.29, a faint breath, then 0.42) | 0.47 s |
| After sentence 3 | 0.40 to 0.43 s | 0.40 s |

Where it comes from:

- **A. Waiting.** "I see." lasts under a second, but sentence 2 takes about 2.1 s to make, and is only started once the first is made. Later sentences were ready in time, but in one English run by only 0.1 s, so a busier computer would wait there too.
- **B. The breath.** After some sentences Kokoro leaves a noise at about -50 dB, far too faint to notice as speech. `close_cut` counts everything above 0.004 (-48 dB) as speech, so it keeps the noise and the silence before it. Over 20 sentences, the planned 0.30 s was really 0.36 s in the middle case and 0.71 s at most. **Turkish doesn't have this:** 0.30 s in all 14 sentences.
- **C. The planned pause:** 0.05 s before each sentence and 0.25 s after it.
- **D. Playback.** `ended` comes 50 to 75 ms after the clip should be over, and the next element needs another 40 to 55 ms, sometimes 100, to start. The very first sound takes 0.3 to 0.5 s to start.

**Checked and not a cause:**
- **Punctuation marks:** the English library can add pauses at marks inside a sentence, 0.25 s after a full stop and up to 0.1 s after a comma. It skips the last mark, and we send one sentence at a time. Commas changed by -21 to +50 ms in three sentences.
- **Splitting inside the engines:** it only starts at about 510 sounds (English) or 300 letters (Turkish). Our sentences are shorter.
- **Buffering:** each sentence arrives whole, so it can't stutter midway.

## 4. Slow speech, or silence?
**Both,** and they should be fixed separately.

- **Slow articulation, from the engine:** in six pairs such as "It costs you your Sunday" and "…your Sunday and your rest", the last word lasted 1.3 to 2.3 times as long as the same word in mid-sentence at speed 1.2, 1.7 in the middle case. Raising the speed doesn't remove this (2.1 at 1.5). People do this too, but here it's followed by a long silence.
- **Silence:** A to D above.

For comparison, when English made all four sentences in one go at 1.2, without the library's added pauses, its own pauses were only 0.10 to 0.28 s and the reply lasted 8.2 s. On the page it lasted 10.2 to 10.5 s. In Turkish there's little to gain that way: 9.0 s in one go, 8.9 to 9.1 s on the page.

## 5. Time to make the sound

| | Sentence 1 | Sentence 2 | Sentence 3 | Sentence 4 |
|---|---|---|---|---|
| English: made in / lasts | 0.65 / 0.94 s | 2.1 / 2.7 s | 2.7 / 3.4 s | 2.1 / 2.8 s |
| Turkish: made in / lasts | 0.7 / 0.85 s | 1.8 / 2.05 s | 2.1 / 3.5 s | 1.6 / 2.4 s |

Sound is made only a little faster than it's spoken. **Faster speech makes this tighter:** each clip gets shorter, and there's less time to make the next.

## 6. Recommendations, most useful first

| | Change | Expected effect | Cost and risk |
|---|---|---|---|
| 1 | **Trim the breath** (`close_cut`): drop a faint bit after a clear silence at the end | English: up to 0.4 s less, in about half the sentences | Small. Must not cut a real quiet ending such as "t" or "s"; test on many sentences |
| 2 | **Shorten the planned pause** from 0.30 to about 0.15 to 0.20 s | 0.10 to 0.15 s less at every boundary, both languages | One number. Too short sounds rushed; choose by ear |
| 3 | **Join a very short first sentence with the next one** | Removes most of the 0.4 to 0.6 s wait, and may make "I see." sound less slow | The Guide starts speaking about 1.5 to 2 s later, unless something else is made faster. The highlighted sentence and interrupting work per sentence and would need care |
| 4 | **Play sentences back to back** with Web Audio's own clock instead of `ended` | About 0.11 s less at every boundary | Medium. Stopping, interrupting and the wave depend on this code |
| 5 | **Raise the English speed to 1.4** | Words really 1.42 times faster instead of 1.14 | Recognition must be checked again, and waiting (A) gets more likely. Do it after 1 to 4 |
| 6 | **Make several English sentences in one go** | The most natural flow | Largest change; the first sound comes later (4.5 s for four sentences) |

**I recommend 1 and 2 together first:** both are in one function, and they help every reply. Then listen again before deciding on 3 and 4.

**Don't raise the Turkish speed:** at 1.28 it already swallows some word endings ([voice notes](conversation-guide-voice.md)), and higher values can make a short sentence silent.

**A speed control in the app** would be a new feature. It should come after these fixes, because speed alone can't shorten A to D.

## 7. How sure this is
- **Measured:** the page three times (English twice, Turkish once) with labelled timings, 20 English and 14 Turkish sentences for the pauses, 10 English ones for speed.
- **"Silence"** means below 0.004 (-48 dB), the same limit `close_cut` uses.
- **One computer** with 2.8 to 3.5 GB of memory free. With less, the waiting gets longer; earlier notes recorded up to 2.4 s.
- **Not measured:** drawn-out last words in Turkish, and other English voices.
- **A person has to judge** what sounds natural. These are only lengths.
