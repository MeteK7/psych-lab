# Testing a faster Turkish speech recogniser (plan, 2026-12-31)

## What your approval covers

**Yes, it covers:**

- downloading the files listed below into their own folder, `voice/local/try-seda`
- running them on this computer, on test recordings only
- writing one short results document

**No, it doesn't cover:**

- any change to the Guide, its voice program or its settings
- replacing Whisper
- any paid request
- anything for English

**What waits for the results:** whether to use this recogniser in the Guide at all. That would be a separate plan and a separate yes.

## Why test it

Whisper starts only after you stop speaking, and takes about 8 seconds in real use. **seda-v0.2** writes Turkish down while you're still speaking. Its maker says the text is ready less than a second after you stop. If that's true on this computer, each turn could be about 7 seconds shorter.

The maker's numbers come from a newer computer and mostly from clear speech. That's why it needs a test here.

## What would be downloaded

| What | From | Size |
|---|---|---|
| The recogniser (`atasoglu/seda-v0.2`, version `f5919dc`), without the parts we don't need | Hugging Face | about 270 MB |
| The program that runs it (`sherpa-onnx` 2.0.4) | PyPI | about 21 MB |
| A small helper from the same maker (`sedalib` 1.5.0), and the standard packages it needs | PyPI | 0.2 MB, plus an estimated 50 MB |

- **Space:** drive C has about 16 GB free, so this fits.
- **Safety:** this is a small, new project with one main author and few users. I'd read the helper's code before running it. After the download, the test runs without the internet.
- **Licence:** the programs are Apache 2.0. The recogniser is CC BY-SA 4.0, which allows use with credit, and asks that changed versions are shared under the same terms. That's fine for a test. It should be checked again before the app is ever published.
- **Removing it:** deleting the folder removes everything.

## The test

Whisper and seda get exactly the same recordings.

**1. The recordings we already have.** 20 Turkish recordings, half of them with noise. They're computer-made voices, so they're easy to repeat but not realistic.

**2. Your own voice.** The 20 sentences below, about ten minutes of work. This part matters most. Read them as you'd really say them. All of them are invented.

| Say it | Sentences |
|---|---|
| Normally | 1. Bugün işte çok yoruldum. |
| | 2. Annemle konuşmak istemiyorum. |
| | 3. Ona kızgın değilim, sadece kırıldım. |
| | 4. Kardeşim aradı ama açmadım. |
| | 5. Arkadaşım beni davet etmedi. |
| | 6. Arkadaşın beni davet etti. |
| | 7. Toplantıda söz aldım, sonra vazgeçtim. |
| | 8. Hayır, öyle demek istemedim. |
| Slowly, with pauses in the middle | 9. Aslında… ne hissettiğimi tam bilmiyorum. |
| | 10. Ona söyleyecektim, ama… söyleyemedim. |
| | 11. Yani… belki de ben yanlış anladım. |
| | 12. Bazen düşünüyorum da… keşke gitmeseydim. |
| Quietly, almost to yourself | 13. Dün gece hiç uyuyamadım. |
| | 14. Kimseye anlatmadım. |
| | 15. Yalnız kalmak istemiyorum. |
| | 16. Artık eskisi gibi değiliz. |
| With an English word or a name | 17. Patronum feedback verdi ama anlamadım. |
| | 18. Selin'e WhatsApp'tan yazdım, cevap vermedi. |
| | 19. Deadline yarın ve hiç hazır değilim. |
| | 20. Zoom toplantısını iptal etmedim. |

Many of these depend on one small ending. "İstemiyorum" and "istiyorum" mean the opposite, and "arkadaşım" and "arkadaşın" are different people. A recogniser that gets those wrong isn't usable here, however fast it is.

**3. Speed in real conditions.** Both are timed with the Guide open in Opera, as you use it, and once with it closed. The sound is fed in at normal speaking speed, as from a microphone.

## How we decide

seda passes only if **all** of these are true:

| | It must |
|---|---|
| Speed | have the text ready within 1 second of the last word in at least half of the recordings, and within 1.5 seconds in 9 of 10, with the Guide open |
| Words | get no more words wrong than Whisper, in your own recordings and in the computer-made ones |
| Meaning | never turn a sentence into its opposite where Whisper gets it right |
| Endings | lose no more last-word endings than Whisper |
| Load | not make Opera or the Guide's voice noticeably slower |

- **If it fails on meaning, we stop,** even if it's very fast.
- **20 sentences are few.** A clear failure would show. A pass would only mean it's worth a closer look, not that it's proven.
- English words written with Turkish spelling, such as "fidbek", are counted separately. The maker already warns about this.

## What you'd do

1. Record the 20 sentences with the Windows Sound Recorder, in one recording, with a short pause between sentences. The recording stays on this computer.
2. Look at the sentences where the two programs differ, and say which mistakes would bother you.

I'd read the written results, so they'd be part of our chat. The sound itself wouldn't.

## What this can't tell us

- **How it works inside the Guide.** The countdown, and seeing your words before they're sent, would stay as they are.
- **English.** It would still use Whisper and take about 8 seconds. An English test would be a separate step, and is worth doing only if this one succeeds.

## Open questions for you

1. Do you approve the downloads listed above?
2. Will you record the 20 sentences? Without them, the test can show speed, but not whether it understands you.
