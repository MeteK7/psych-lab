# seda and Whisper compared (Turkish, 2027-01-01)

This covers both stages of the [test plan](conversation-guide-recogniser-test-plan.md): 20 computer-made recordings, then 20 sentences in the user's own voice. The Guide, Whisper and the voice service weren't changed, and no paid requests were made.

## In short

**seda is much faster than Whisper and made fewer mistakes, also with a real voice.** Its weak point is English words.

| | seda fast | Whisper |
|---|---|---|
| **Your voice:** text ready after the last word, typically | **1.0 s** | 6.5 s |
| **Your voice:** sentences with a mistake | **3 of 20** | 7 of 20 |
| Computer voices: text ready, typically | **1.3 s** | 9.6 s |
| Computer voices: words wrong | **2 of 168** | 10 of 168 |
| Share of the processor | 1.5 to 2.4% | 27 to 29% |

This is one person and 20 short sentences. It shows that seda is worth a next step, not that it's proven.

## Your voice

Both programs got the same recording, sentence by sentence, with the Guide's usual wait of 0.8 seconds of silence.

| | Text ready, typically | 9 in 10 within | Sentences with a mistake | Words wrong, of 86 |
|---|---|---|---|---|
| seda fast | **0.98 s** | 1.05 s | 3 | 4 |
| seda balanced | 1.03 s | 1.10 s | 2 | 3 |
| seda accurate | 1.77 s | 2.01 s | **1** | 2 |
| Whisper | 6.50 s | 7.25 s | 7 | 12 |

With seda fast, a word appeared about 0.6 seconds after it was said.

**Every sentence where a program made a mistake:**

| | You said | seda fast | seda balanced | seda accurate | Whisper |
|---|---|---|---|---|---|
| 7 | Toplantıda söz aldım… | correct | correct | correct | **Toplanta da** söz aldım… |
| 9 | Aslında… ne hissettiğimi tam bilmiyorum. | correct | correct | correct | Aslında **neyse temetam** bilmiyorum. |
| 11 | Yani… belki de ben yanlış anladım. | correct | correct | correct | Yani **bil ki** de ben yanlış anladım. |
| 13 | Dün gece hiç uyuyamadım. | **Gün** gece… | correct | correct | **Gün** gece… |
| 17 | Patronum feedback verdi… | Patronu**n** feedback… | Patronu**n** feedback… | correct | Patronu**n** feedback… |
| 18 | Selin'e WhatsApp'tan yazdım… | correct | correct | correct | **Selena WhatsApp'dan** yazdım… |
| 19 | Deadline yarın ve hiç hazır değilim. | **Dead Lineer'ın** ve hiç… | **Deneyin** ve hiç… | **Dead Lineer'ın** ve hiç… | correct |
| 20 | Zoom toplantısını iptal etmedim. | correct | correct | correct | **Züm** toplantısını… |

- **The one that matters most for seda is 19.** All three settings lost "deadline", and "yarın" (tomorrow) with it. Whisper got this right. "feedback", "WhatsApp" and "Zoom" were fine.
- **Sentence 9 matters most for Whisper.** It lost "ne hissettiğimi" (what I feel), which is the kind of thing people say to the Guide.
- **Negations:** neither program lost any.
- **"Arkadaşım" and "Arkadaşın"** (5 and 6) were right in both.
- **Sentences 13 and 17** went wrong the same way in two different programs, so those sounds may simply have been unclear in the recording.
- **How seda's text looks:** it left out the full stop in 11 of 20 sentences, and wrote two words in capitals: "ARKADAŞIN" and "TOPLANTISINI". The meaning isn't affected, but you'd see it on the screen. Whisper didn't do this.

**With a silence of only 0.25 seconds,** seda fast was ready in 0.40 seconds, but cut sentence 10 in two at your pause: "Ona söyleyecektim ama / Söyleyemedim". So a wait that short isn't suitable.

**What your recording doesn't test:**

- **Really quiet speech.** Sentences 13 to 16 were only slightly quieter than the others.
- **Long pauses.** Your pauses were shorter than 0.8 seconds, so none of them split a sentence.

# Computer-made recordings

## What was compared

seda has three settings. Whisper ran as a separate copy, with the same model file and settings as the Guide.

| Name | How it works |
|---|---|
| **seda fast** | writes words as you speak, in steps of 0.64 seconds |
| **seda balanced** | the same in steps of 1.28 seconds, and also uses a language model to choose likely words |
| **seda accurate** | writes live words, then works through the whole sentence again at the end |
| **Whisper** | waits for you to stop, then works through the whole recording |

Every recording was played in at normal speaking speed, as from a microphone. Opera was open, with the Guide's page in it.

## Speed

Both programs need a short silence to know you've stopped. The Guide waits 0.8 seconds, so that's the fair comparison:

| After 0.8 seconds of silence | Text ready after the last word (typical) | 9 in 10 were ready within | Of that, computing (typical) |
|---|---|---|---|
| seda fast | **1.29 s** | 1.46 s | 0.13 s |
| seda balanced | 1.45 s | 1.78 s | 0.34 s |
| seda accurate | 4.05 s | 5.78 s | 3.04 s |
| Whisper | **9.62 s** | 16.21 s | 8.40 s |

seda could also use a shorter silence:

| After 0.25 seconds of silence | Typical | 9 in 10 within | Ready within 1 second |
|---|---|---|---|
| seda fast | **0.67 s** | 0.80 s | 20 of 20 |
| seda balanced | 1.02 s | 1.20 s | 10 of 20 |
| seda accurate | 2.70 s | 4.60 s | 0 of 20 |

A wait that short would cut a sentence at many natural pauses. These recordings have almost none, so that risk doesn't show here.

**With Talk mode listening** (the Guide in a second, hidden browser, 10 of the recordings): seda fast 0.74 s and balanced 1.06 s after a 0.25-second silence, Whisper 11.04 s after 0.8 seconds.

## Words appearing while you speak

| | First words appear after you start | A word appears after you say it | Shown words that later changed |
|---|---|---|---|
| seda fast | 0.9 s | 0.6 s | none |
| seda balanced | 1.3 s | 1.1 s | 2 |
| seda accurate | 0.8 s | 0.8 s | 1 |
| Whisper | nothing until the end | – | – |

- Words arrive in small groups, and a long word can first appear half-written: "konuş", then "konuşmam".
- When each word was said is taken from seda's own timing, so the middle column is approximate.

## Accuracy

| | Quiet (84 words) | With noise (84 words) | Together |
|---|---|---|---|
| seda fast | 2 wrong | 0 wrong | **2** |
| seda balanced | 2 | 2 | 4 |
| seda accurate | 2 | 2 | 4 |
| Whisper | 1 | 9 | **10** |

**Every mistake:**

| | Said | Written | Does it matter? |
|---|---|---|---|
| seda fast | aramak da istemiyorum | aramakta istemiyorum | Spelling: "da" joined to the word. Still understandable |
| seda balanced, accurate | her şeyden (twice) | herşeyden | Spelling only |
| Whisper | Ev arkadaş**ım** | Ev arkadaş**ın** | **Yes:** "my flatmate" became "your flatmate" |
| Whisper, noise | aklı**m** | aklı**n** | **Yes:** "my mind" became "your mind" |
| Whisper, noise | Ev arkadaşım bulaşıkları yine yıkamamış, söylesem kavga çıkar… | Kavga çıkar… | **Yes:** half the sentence is missing |
| Whisper, noise | gürültülü | gürültüde | A little: wrong ending |
| Whisper, noise | salı, dokuz buçukta | samı, 9.5'da | Yes: the day is lost, and the time is badly written |

Differences in how numbers are written, such as "3" and "üç" or "9.5'da" and "dokuz buçukta", weren't counted as mistakes.

- **Negations:** the recordings contain 20 words with a negation, such as "istemiyorum" or "değilim". seda kept all 20 in all three settings. Whisper lost one, "yıkamamış", in the missing half sentence.
- **Pauses:** six recordings had a 1.2-second pause put in. Both programs got every word right.
- **A longer message (57 words):** seda fast had no mistakes, Whisper and seda accurate 1, seda balanced 3.
- **Silence and faint hiss:** seda wrote nothing. Whisper wrote "(Müzik)" and "(KAPIŞI SESİ)". The Guide already removes such notes.

## Load on the computer

| | Share of the whole processor | Processor time for each recording | Memory, at most |
|---|---|---|---|
| seda fast | 2.4% | 1.1 s | 282 MB |
| seda balanced | 3.7% | 1.7 s | 318 MB |
| seda accurate | 7.0% | 4.6 s | 565 MB |
| Whisper | 27.2% | 31.4 s | 490 MB |

- seda's work is spread over the time you speak. Whisper's comes all at once, after you stop.
- seda's memory includes the small program that adds capitals and punctuation. English would still need Whisper, so its memory would come **on top**. That matters: free memory fell to about 0.3 GB at times during the test.
- While Talk mode listened, its check for speech answered within 0.09 s with seda fast, 0.26 s with balanced and 0.36 s with Whisper at the slowest moment. Without any recogniser it was 0.05 s.

## Against the rules we set

| Rule | seda fast | seda balanced | seda accurate | |
|---|---|---|---|---|
| Ready within 1 s in half, 1.5 s in 9 of 10 | passes | just passes | **fails** | with a 0.25-second silence |
| No more words wrong than Whisper | passes | passes | passes | all 20 together; in the 10 quiet ones Whisper had 1 and seda 2 |
| Never reverses a meaning | passes | passes | passes | |
| No more lost endings | passes | passes | passes | |
| Doesn't slow Opera or the voice | no sign of it | no sign of it | not tested in Talk | the Guide's spoken voice wasn't timed |

**On your voice** the results are the same: fast and balanced pass every rule, and accurate is again too slow. No sentence was turned into its opposite, but sentence 19 lost its meaning in all three settings. Our rules didn't cover that, so it's for you to judge.

**seda fast is still the best choice.** Over both stages, fast got 6 words wrong, balanced 7 and accurate 6, so accuracy doesn't separate them. Fast shows words soonest and uses the least memory and processor.

## Limits of this test

- **One real voice, 20 short sentences.** Other people, emotional speech, really quiet speech and long messages in a real voice are untested.
- **Ten different computer-made sentences.** Their noisy versions are the same sentences with hiss added. One or two mistakes more or less could be chance.
- **The voices may suit seda.** Its maker trained it partly on computer-made speech.
- **Other programs were open** and used a changing share of the processor, so the times vary. The gap between 1.3 and 9.6 seconds is far larger than that.
- **The end of speech** was found in two different ways in the two stages, so compare the programs within a stage, not the stages with each other.
- **Memory is tight.** During one run, free memory fell to 0.04 GB. My test copy of Whisper was running too, but seda would still add about 0.3 GB to what the Guide uses now.
- **Never tested with Opera closed.** I didn't close your browser.
- **In the Talk check,** the Guide turned its microphone off after two quiet minutes, as it should. Whisper's last recordings therefore ran without it listening.
- **The first run was thrown away.** The noise I had added contained a copy of the speech. I fixed it and ran everything again.

## What it could mean for the Guide

In the five ordinary turns we watched, Whisper took 7.6 to 8.4 seconds of a total of about 18 to 26. seda could remove nearly all of that part for Turkish. **This is an estimate, not a measurement:** nobody has tried it inside the Guide. The AI's own time and the countdown would stay the same.

## Next

Whether to go further is the user's decision. If so, the next step is a plan for trying seda in the Lab, for Turkish only. It would need answers to these questions:

- What happens with English words such as "deadline"? You'd still see and could correct the text before it's sent.
- How are the missing full stops and the capitals handled?
- Is there enough memory for seda next to Whisper, which English still needs?
- What does its licence (CC BY-SA 4.0) ask for if the app is published?

The test files and detailed results are in `voice/local/try-seda` (about 550 MB, ignored by Git), with your recording in `own`. Deleting that folder removes everything.
