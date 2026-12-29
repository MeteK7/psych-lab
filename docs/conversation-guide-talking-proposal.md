# Talking with the Guide: continuous conversation and a new screen (2026-12-27)

**Approved, and steps 1 and 2 are built in the Lab** the same day, with made-up replies. **Tried by the owner (2026-12-27): "It feels natural".** That was with made-up replies, which arrive almost at once. It isn't recorded whether loudspeakers or headphones were used. Step 3, the live trial, was done on 2026-12-28: [the result](conversation-guide-talking-trial.md). Step 4 waits for its own approval. **Decided on 2026-12-28:** the waiting time is judged with the live AI, without simulated delays, and nothing is made faster before that.

**Changed while building, after the owner's comments**
- **Timings are first settings,** all in one place (`PACE` in `guide-ears.ts`). What you say is written down after 0.8 seconds of silence, while you can go on. Your turn can end only after 1.5 seconds of silence and once every word is on the screen. Then you have 2 seconds plus 0.1 for each new word, and twice that when it sounds unfinished ("ama", "because", "…").
- **You can confirm every message yourself:** "Send only when I press Send". Send, Edit and Discard are there in any case.
- **No speech is dropped silently.** What you say while the Guide is replying is shown and waits for you. Words that may be the Guide's own voice are shown with a question, not dropped. After that, the microphone waits while the Guide speaks, and the screen says so, until you confirm that it was you. After a cough, the Guide goes on from the same sentence.
- **Any sign of danger stops talking,** not only prepared messages: the microphone goes off, and only "Please look at the screen." is said. A checked reply can still be heard with Listen. The same happens when a reply doesn't come, is blocked or can't be checked.
- **"Need help now?" turns the microphone off,** because you may be about to make a call.

**Checked in the browser with recorded samples as the microphone:** a pause in the middle of a Turkish message joined into one, with every word right. The Guide stopped 0.4 seconds after someone talked over it. Its own voice, played into the microphone, was shown and held. With a pause in the message, it took about 14 seconds from the last word to sending, because the second part waits for the first to be written down.

**Polished on 2026-12-28, after walking through the whole page**
- **The microphone stays off after editing** if it was off before. Pressing Send or Discard used to turn it back on, even after a pause.
- **Words that are already there,** for example from an exercise, can be sent, corrected or deleted without turning the microphone on.
- **Notes, exercises and help open where you can see them,** also when the column beside the conversation was scrolled.
- **"Keep my sentence" with notes off** shows the sentence, and says that notes have to be turned on to save it.
- **When you try an answer again,** the line you're answering is the large one.
- **"Back to the conversation" is at the top** of the side-by-side view, where it isn't covered.
- **An unfinished note stays** when you close the notes and open them again. It's lost when you open an exercise or leave the page.

**Waiting and speed:** no simulated delays and no speed work for now (owner's decision, 2026-12-28). The wait is judged when the live AI is in use.

## What was approved
- **Yes:** building steps 1 and 2 below in the Lab, in English and Turkish, with made-up replies. One download: the speech detector Silero (`silero_vad.onnx`, 2.2 MB, MIT licence, from its official GitHub page).
- **No:** paid requests, real people or real words, changes to the Guide's instruction, its check, the relay or the prepared messages, commits, or any other download.
- **Waits for its own approval:** the live trial (step 3) and anything that makes replies faster (step 4).

## What we have
The voice works, but every turn needs four presses: Speak, Done, Send, Listen. The screen is a message form with voice buttons added. The parts underneath can stay: recognition, both voices, the conversation itself, and the check of every reply.

## The biggest obstacle is waiting, not pressing
From when you stop talking to when the Guide's voice starts:

| Part | Now | Where the number comes from |
|---|---|---|
| Noticing that you've stopped | about 1.5 s | my choice, to be tuned with your voice |
| Turning speech into text | 5 to 10 s | measured on this laptop |
| Time to correct or cancel | about 2.5 s | my choice, to be tuned with your voice |
| The Guide's reply and its check | about 11 s, 8 to 19 in the live trial | measured |
| First sound of the voice | 0.5 to 3.5 s | measured |
| **Together** | **about 20 to 28 s** | sum of typical values; recognition starts during the pause |

Conversation mode removes the presses. It doesn't remove this wait. The screen has to make the wait calm and clear, and step 4 is about making it shorter.

## The two modes
**Talk (default).** You press **Start talking** once. That's the only way the microphone goes on.
1. **You talk.** Pauses are fine.
2. **After about 1.5 seconds of silence,** your words are turned into text and shown large.
3. **They're sent by themselves about 2.5 seconds later.** Keep talking, and your new words join the same message. Press **Edit** or **Discard**, and nothing is sent.
4. **The Guide's checked reply appears and is read aloud.** The sentence being read stands out.
5. **You interrupt** by talking, or with the space bar or a click. The voice stops, and the full text stays on the screen.
6. **Then it's your turn again,** without a press.

**Write.** Today's page as it is: type, dictate, read, edit, send, Listen. You can switch at any time, and the conversation stays. Switching to Write turns the microphone off. If the voice program isn't running, the page opens in Write.

## Decisions I made, and why
- **Pauses: only a speech detector, no second model that guesses whether you've finished.** People stop to think when something is hard. If the Guide takes a pause for the end, you just go on talking and the message stays open, so a wrong guess costs nothing. A model for this exists and lists Turkish (Smart Turn, 8.7 MB). I'd only add it if you get cut off in practice.
- **The detector runs in the voice program,** which already has what it needs. The web app gets no new package.
- **The Guide mustn't hear itself.** Three layers: the browser removes its own sound from the microphone; while the Guide speaks, the microphone only listens for an interruption, which takes about half a second of clear speech; and words that mostly repeat what the Guide is saying are dropped. Whether this holds with your laptop's loudspeakers has to be tried. If it doesn't, interrupting with the space bar or a click stays, and talking over the Guide works with headphones only.
- **The microphone goes off** when you press Pause or Esc, switch to Write, open an exercise, leave the tab, or say nothing for two minutes. Esc also stops the voice.
- **Fewer AI requests, not more.** Nothing goes to the AI before the correction time is over, so a pause doesn't send half a message.

## Safety when nobody may be looking at the screen
Until now you had to press Listen. Automatic speech changes two things:
- **A prepared safety message stays silent,** because no professional has approved it yet. Someone who's only listening would hear nothing at the most serious moment. My proposal: talking pauses, the message fills the screen, help opens as it does now, and the voice says one neutral sentence: "Please look at the screen." The same sentence is used for every other problem, such as a missing reply, so it reveals nothing to someone nearby.
- **A reply marked as being about abuse isn't read aloud by itself.** Someone could be in the next room. The same neutral sentence is said, and Listen stays available.

Both belong in the professional review. So does one new risk: **a misheard word can be sent before you notice.** In tests, recognition once dropped half a sentence without a sign. That's why your words are shown large before they're sent.

## The screen
**The words are the centre.** What's being said now is large and in the middle. What was said before moves up and gets quieter, and you can scroll back to it.

**Since 2026-12-29 a wave takes the line's place** ([what it does](conversation-guide-finished.md)). The meanings below are the same, except that the wave moves slowly while a reply is being prepared.

**One line shows whose turn it is.** It replaces buttons and status texts, and it always means something:
- **You talk:** it moves with your real voice, so you can see that you're heard.
- **The correction time:** it shortens until your words are sent.
- **The reply is being prepared:** it's still.
- **The Guide speaks:** it moves with the Guide's voice.

No face, no glowing ball and no typing dots. They'd suggest a person, or fill time without telling you anything.

**What stays in sight:** "Need help now?", "Leave quickly", Pause, and the switch between Talk and Write. Language, Notes, Exercises and New conversation move into one quiet row that steps back while you talk. The page keeps the platform's colours and its light and dark versions.

## On-screen text
| Where | English | Turkish |
|---|---|---|
| Switch | Talk / Write | Sesli / Yazılı |
| Start | Start talking | Konuşmaya başla |
| Under Start | The microphone stays on until you pause it. It may pick up other people nearby, and they may hear the Guide. | Mikrofon, sen duraklatana kadar açık kalır. Yakınındakilerin sesini de alabilir, onlar da Rehber’i duyabilir. |
| You talk | Listening. Take your time. | Dinliyorum. Acele etmene gerek yok. |
| Your words are being written down | Writing down your words. You can keep talking. | Söylediklerini yazıya döküyorum. Konuşmaya devam edebilirsin. |
| Before sending | Keep talking to add more. Otherwise, this will be sent in a moment. | Eklemek istediğin bir şey varsa konuşmaya devam et. Yoksa birazdan gönderilecek. |
| Waiting for you | Press Send when you’re ready, or keep talking to add more. | Hazır olduğunda Gönder’e bas ya da konuşmaya devam et. |
| Buttons there | Send / Edit / Discard | Gönder / Düzelt / Sil |
| Editing | The microphone is off while you edit. | Sen düzeltirken mikrofon kapalı. |
| The Guide speaks | To interrupt, just start talking or press the space bar. | Araya girmek için konuşmaya başla ya da boşluk tuşuna bas. |
| After a possible echo | To interrupt, press the space bar. The microphone doesn’t listen while the Guide is speaking. | Araya girmek için boşluk tuşuna bas. Rehber konuşurken mikrofon seni dinlemez. |
| Button there | Interrupt | Araya gir |
| Said while the Guide replied | You said this while the Guide was replying, so it hasn’t been sent. | Bunu Rehber yanıt verirken söyledin, bu yüzden henüz gönderilmedi. |
| Possible echo | Is this what you said? The microphone may have picked up the Guide’s own voice, so it hasn’t been sent. | Bunu sen mi söyledin? Mikrofon Rehber’in kendi sesini almış olabilir, bu yüzden henüz gönderilmedi. |
| Button there | Let the Guide go on | Rehber devam etsin |
| Not understood | I couldn’t make that out. Could you say it again? | Ne dediğini anlayamadım. Tekrar söyler misin? |
| Pause | Pause / Continue | Duraklat / Devam et |
| Paused | Paused. The microphone is off. | Duraklatıldı. Mikrofon kapalı. |
| After two quiet minutes | It’s been quiet for a while, so the microphone is off. | Bir süredir ses gelmediği için mikrofon kapatıldı. |
| Something to read | Talking is paused and the microphone is off, so that you can read this. | Bunu okuyabilmen için sesli konuşma duraklatıldı, mikrofon kapalı. |
| Said aloud then | Please look at the screen. | Lütfen ekrana bak. |
| The voice program stopped | The voice program stopped answering, so your last words may be missing. You can go on in writing. | Ses programı yanıt vermedi, son söylediklerin eksik kalmış olabilir. Yazarak devam edebilirsin. |
| Option | Send only when I press Send | Yalnızca ben Gönder’e basınca gönder |

Everything else on the page keeps its present wording.

## Steps
1. **Conversation mode and the new screen, together.** Made-up replies, both languages, interrupting with the space bar or a click. You try it.
2. **Interrupting by talking.** You try it with loudspeakers and with headphones.
3. **One small live trial** with an invented situation, to see how the real waiting feels. It costs money, so it needs your approval and a limit.
4. **Shorter waiting, only if the trial shows it's needed.** Three ways, each decided separately:
   - **A shorter listening window for Whisper:** free. **Tested on 2026-12-28 and not used:** about 4 seconds faster, but it lost the ending of Turkish words more often ([results](conversation-guide-voice.md)).
   - **Your laptop's graphics card (GTX 950M):** Whisper doesn't use it today. It needs a download of 736 to 766 MB, and very likely a newer graphics driver, because yours is from 2018. I haven't measured how much it would help.
   - **Less thinking before each reply:** most of the Guide's reply is the AI thinking, not writing. This would probably save the most, but it changes the frozen conversation and needs new paid tests.

After step 3, real faults get fixed, and this closes. No open-ended tuning.

## What we can't know yet
- Whether 20 seconds or more between turns can feel like a conversation at all. Step 3 answers that.
- Whether echo removal works well enough with your loudspeakers and in your room.
- How well pauses are judged with real, hesitant speech. So far only computer voices were measured, and you tried the buttons.
- Whether the computer keeps up when it listens and speaks at once. English speech is made only just fast enough today.

**Sources:** [Silero VAD](https://github.com/snakers4/silero-vad), [Smart Turn](https://github.com/pipecat-ai/smart-turn), [echo cancellation in browsers](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/echoCancellation), [whisper.cpp releases](https://github.com/ggml-org/whisper.cpp/releases)
