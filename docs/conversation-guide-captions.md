# A Conversation Guide: captions in Talk

Built in the Lab on 2026-12-30, at the owner's request. Talk is for listening, so it no longer shows the transcript. The whole conversation is under **Write**.

## The styles
Press **Aa** under the wave. The list stays open while you try styles, and closes with Esc or a press elsewhere. The voice and the microphone go on. The choice is kept in this browser (`guide-captions-v1`) and only you change it. Crossing is used until you choose.

| Style | What you see |
|---|---|
| Lanterns | Important words hang down side by side, small ones rest between them |
| Crossing | One important word is the spine, the rest is built around it |
| Breath | Words leave the wave, rise and dissolve |
| Near and far | The important word is very large, the others small and close |
| One word | Only the important word of each phrase |
| Plain captions | The sentence being said, as an ordinary subtitle |
| Off | Nothing while the Guide speaks |

## What is always ordinary, readable text
Whatever the style, also with Off:
- **Safety messages** and replies that open support, for as long as they're the newest message.
- **Your own words,** from when they're written down until they're sent. They can be corrected or discarded there.
- **A reply you didn't hear,** because the microphone was off, the voice was stopped, or the browser didn't allow sound yet.
- **Your message when no reply came to it.**

## Your own speech
Your words exist only after you pause and this computer has written them down. While you speak, only the wave answers. The words then appear all at once, as text to check, and are never played back as if they were live.

## How it works
- `guide-caption-words.ts`: finds the phrases, when each word is heard, and which word stands out. No AI, and nothing is sent anywhere.
- `guide-caption-styles.ts`: places the words of each phrase.
- `guide-captions.ts`: draws them. `guide-caption-picker.ts`: the Aa button.
- `lab-guide-page.ts` (`readable`): decides what is ordinary text.

## Limits
- **Timing is an estimate** from syllables and pauses, so a word can be a little early or late.
- **The important word is chosen by a plain rule** (longer, louder, later, not a small word). It doesn't understand the sentence.
- **A low window** has no room for the artistic styles, and shows plain captions instead. At 1280 × 720 this happens during the greeting, because the notices about the AI and privacy are on the page too.
- **Without movement** (the computer's setting for less animation), words don't move, and Breath looks like Lanterns.
- **Screen readers** get the conversation itself, not the captions.
