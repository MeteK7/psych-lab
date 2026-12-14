# CS3 self-test: the script (revision 3 wording)

> **Source:** [`../cs3-reassessment.md`](../cs3-reassessment.md), revision 3, §5–§7. Defaults until §11 is answered:
> - **two possibilities;**
> - **with no hunch**, "about you" comes first.
>
> **Used by:** [`walkthrough.html`](walkthrough.html), which follows this script line for line. Step ids (`S1`, `S2`…) are the same in both. **This script is the wording the psychologist reviews.**
>
> **Conventions:**
> - Text in *italics* is shown on screen. A **[tap]** is a button. **[words]** is an optional text field.
> - A field's label is always: *In your own words, if you like. Only you see this, and nothing is saved.*
> - Tapping a starting point fills its words into the field. The person can keep them, edit them, or type their own.
> - Every step after S1 has **Back**.

---

## Header (always shown, small)
*Test page for "Not enough to go on" (CS3, revision 3). Nothing you type or tap is saved or sent. Closing or reloading this tab erases it.*

---

## S1. What's on your mind? (the scope gate)
*What's on your mind?*

**[tap]** one of:
- `g_wonder`: *Someone's reply, silence or change of plan has left me wondering.* → **S2**
- `g_meaning`: *I know what happened. It's what it says about me that hurts.* → **R_CS1**
- `g_todo`: *Something I need to decide or get done.* → **R_PLAN**
- `g_heavy`: *Something heavier: a loss, my health, my safety, or someone hurting me.* → **END_SAFETY**
- `g_none`: *Nothing right now. Show me one.* → **S2G**

Small print under the options (the existing exercise safety line): *These exercises are for everyday situations, like learning, work or friends. They aren't for painful experiences such as loss, abuse or health worries, or for times of crisis. If that's where you are, talk to someone you trust or a support line. You can stop at any time.*

### R_CS1
*"Other ways to read it" is made for that.*
- **[tap]** *Go there* → **END_ROUTE** (CS1)
- **[tap]** *Stay here* → **S2**

### R_PLAN
*"Plan your first step" may fit better.*
- **[tap]** *Go there* → **END_ROUTE** (Plan your first step)
- **[tap]** *Stay here* → **S2**

### END_SAFETY
*This exercise isn't the place for that. If that's where you are, talk to someone you trust or a support line.*

The page ends here, with no exercise. **[tap]** *Start again*.

### END_ROUTE
*In the app, this would open "{Other ways to read it | Plan your first step}". This test page ends here.* **[tap]** *Start again*.

---

## S2. The moment
*What kind of moment is it?*

**[tap]** one of:
- *A message with no reply*
- *A short or odd reply*
- *A plan changed or cancelled*
- *Someone seemed quiet or distant*
- *Something else*

**[words]**, labelled *In a few words, if you like. Only you see this, and nothing is saved.* Tapping doesn't fill this field: the person's own words describe the moment.

**[tap]** *Continue*, enabled once a kind is tapped or words are typed → **S3**

### S2G. Pick a moment (given situations)
*Pick one to try it with:*

**[tap]** one of:
- *Your teacher writes "Come and see me after class" on your assignment.*
- *A friend hasn't replied to your message for a day.*
- *Your manager moves your weekly meeting without saying why.*
- *In a group chat, your suggestion gets no reactions.*
- *Your essay comes back with: "Interesting, but is this the right question?"*
- *A classmate walks past you without saying hello.*

→ **S3**. From here on, the chosen situation is shown as *The moment: …*

---

## S3. What you most want to know
*What do you most want to know about it?*

**[tap]** starting points:
- *Whether they're upset with me*
- *Whether I did something wrong*
- *Whether they still want to meet or talk*
- *What they meant*
- *It just stung: I don't need to know anything*

**[words]**, prefilled by a tap.

**[tap]** *Continue*:
- if *It just stung* is the selected starting point → **S3_STUNG**;
- otherwise → **S3B**.

### S3_STUNG
*Then there's nothing to work out. Only what, if anything, you'd like to do.*

**[tap]** *Continue* → **S5**. No hunch is asked, so S6 uses the no-hunch order.

## S3B. Your hunch
*And your hunch right now?*

**[tap]** one of, advancing straight to **S4**:
- `h_about`: *That it's about me, and something's wrong*
- `h_none`: *That it's nothing to do with me*
- `h_open`: *No hunch either way*

---

## S4. Could what you have tell you?
Shown above: *You want to know: {their words}*

*Could what you have tell you that?*

**[tap]** one of:
- `k_yes`: *Yes, what I know answers it.* → **S4Y**
- `k_loop`: *Not really. I keep going over it, but it doesn't tell me.* → **S4_LINE**, loop version
- `k_only`: *No. Only they could tell me.* → **S4_LINE**, short version
- `k_unsure`: *Not sure.* → **S4U**

### S4Y
*What tells you?*

**[tap]** one of:
- *They said so* → **S4_KNOWN**
- *Something they did makes it clear* → **S4_KNOWN**
- *On second thought, not really* → **S4_LINE**, short version

### S4_KNOWN
*Then you have something to go on.*

**[tap]** *Continue* → **S5**, in *known* mode: S6 and S7 are skipped, and the ending offers "Plan your first step".

### S4_LINE
- **Loop version:** *Then going over it again won't either. The answer is with them, or with time.*
- **Short version:** *The answer is with them, or with time.*

**[tap]** *Continue* → **S5**

### S4U
*What do you actually know?*

**[tap]** starting points:
- *Only what I saw on my screen*
- *What they said*
- *What someone else told me*

**[words]**, prefilled by a tap.

**[tap]** *Continue* → **S4U_SIDE**

### S4U_SIDE
*What you want to know, and what you know*

The two answers, side by side, with no comment:

*You want to know: {their question}*
*What you know: {their answer}*

**[tap]** *Continue* → **S5**

---

## S5. Your move
*What do you feel like doing about it?*

**[tap]** starting points. The kind in brackets isn't shown; it decides branches.
- *Say nothing for now* (waiting)
- *Reply as I normally would*
- *Ask them plainly about it*
- *Wait until a set time, then decide* (waiting)
- *Tell them how it felt*
- *Check again* (waiting)

**[words]**, prefilled by a tap. Words typed with no tap count as the person's own move, of no particular kind.

**[tap]** *Continue*:
- known mode → **END**;
- otherwise → **S6**.

There is deliberately **no** starting point to apologise or to ask whether they're upset (appeasement guard).

### S5R. Another move (reshaping)
*What else could you do?* The same starting points and **[words]**, empty. **[tap]** *Continue* → **S6** (the next round).

---

## S6. Would you be glad?
Shown above: *Your move: {their move}*

**Two possibilities, one after the other**, each with the same question:
> *If this were it, would you be glad you did this, or wish you hadn't?*
> **[tap]** *Glad* · *Not sure* · *Wish I hadn't*

**Order and labels:**
| Hunch | First | Second |
|---|---|---|
| `h_about` | *If it is about you, and something's wrong*, labelled *your hunch* | *If it's nothing to do with you* |
| `h_none` | *If it's nothing to do with you*, labelled *your hunch* | *If it is about you, and something's wrong* |
| `h_open`, or *It just stung* | *If it is about you, and something's wrong* | *If it's nothing to do with you* |

Underneath both: *It could also be somewhere in between.*

**[tap]** *Continue*, enabled when both are answered → **S7**

---

## S7. What your answers show
Short forms in the reflections: "about you" is *something's wrong*; "nothing to do with you" is *it's nothing to do with you*.

**Rules, in this order:**
1. **Glad at both ends:** *You'd be glad of this whichever way it is.*
   - **[tap]** *Continue*:
     - waiting move → **S_LIMIT**;
     - otherwise → **END**.
2. **Not sure at both ends:** *It's hard to tell from here. That's all right.*
   - **[tap]** *Try another move* → **S5R**
   - **[tap]** *Wait with a time limit* → **S_LIMIT**
   - **[tap]** *Keep this one*:
     - waiting move → **S_LIMIT**;
     - otherwise → **END**.
3. **Otherwise** (not glad at both ends):
   - **The reflection repeats their answers:**
     - glad at one end: *You'd be glad of this if {that end}, less so if {the other end}.*
     - glad at neither: *You wouldn't be glad of this either way.*
   - **Fewer than two reshapes so far:** *Want to find a move you'd be glad of either way?*
     - **[tap]** *Try another move* → **S5R**
     - **[tap]** *I don't think any move would be* → **S_ASK**
     - **[tap]** *Keep this one*:
       - waiting move → **S_LIMIT**;
       - otherwise → **END**.
   - **Two reshapes already:** *Then the answer may matter. This could be when finding out is worth it.*
     - **[tap]** *Find out* → **S_ASK**
     - **[tap]** *Keep my move*:
       - waiting move → **S_LIMIT**;
       - otherwise → **END**.

## S_ASK. Asking well
*Then the answer matters. This is when finding out is worth it.*

*How could you ask, so it's easy to answer?*

**[tap]** starting points:
- *Ask about the plan, not about how they feel*
- *Say you weren't sure what they meant, and ask*
- *Ask if now's a good time to talk*

**[words]**, prefilled by a tap.

Below: *An answer may not settle everything.*

**[tap]** *Continue* → **END**. Their ask becomes their move.

## S_LIMIT. A time limit
*If nothing's changed by…*

**[tap]** *tonight* · *tomorrow* · *the end of the week*

*…then I'll*

**[tap]** *ask once* · *let it go* · *decide then*

**[words]**, labelled *Or in your own words, if you like*.

**[tap]** *Continue*, enabled when both parts are tapped or words are typed → **S_PULL**

## S_PULL
*Is the pull to check strong right now?*
- **[tap]** *Yes* → **S_PULL_OFFER**
- **[tap]** *No* → **END**

### S_PULL_OFFER
*Would you like to spend a minute watching it, without doing anything about it?*
- **[tap]** *Start the minute* → **S_WATCH**
- **[tap]** *Not now* → **END**

## S_WATCH. Watching the pull
*For the next minute, don't do anything about it. Just move the line when the pull changes.*

- **The line:** a slider from *weak* to *strong* (0–10), starting where the person sets it first, at 5 by default. It can be moved with the arrow keys.
- **Time:** *{seconds} seconds left*. Always available: **[tap]** *Stop*.
- **The trace:** recorded once a second, in the open tab only.

→ **S_WATCHED** at 60 seconds, or on *Stop*.

### S_WATCHED
- **Their trace** is shown back as a simple line.
- **What the page says about it** (first rule that applies):
  - the peak is at least 2 above the start, and the end at least 2 below the peak: *It rose, then eased.*
  - the end is at least 2 below the start: *It eased over the minute.*
  - otherwise: *It stayed about the same. That happens, and you carried it anyway.*
- **If stopped early:** *You stopped after {n} seconds. That's fine.*

**[tap]** *Continue* → **END**

---

## END. What you leave with
*What you leave with*

1. **Their move:**
   - known mode: *You have something to go on. Your move: {move}*;
   - otherwise: *Your move: {move}*.

   **[tap]** *Copy*. If the move came from a starting point unchanged, there's also **[tap]** *Put it in your own words*, which opens **[words]** prefilled with the move. Copy then copies whatever is in the field.
2. **If there's a time limit:** *If nothing's changed by {when}, then I'll {then}.*
3. *Two questions to keep:*
   - *Can thinking get me this answer?*
   - *Whichever way it is, would I be glad I did this?*
4. **In known mode:** *In the app, "Plan your first step" would be offered here.*
5. **If the moment was a given one:** *Is there a moment of your own where this would help?* This is plain text, not a field.

**[tap]** *Start again* clears everything.

**For the reviewer** (a closed section, opened only by choice): *Time per step*, listed with the note sheet's numbers. Rounds of S6 are listed separately. The steps map as follows:
| Note-sheet step | Script steps |
|---|---|
| 1 | S1, R_CS1, R_PLAN |
| 2 | S2, S2G |
| 3 | S3, S3_STUNG, S3B |
| 4 | S4, S4Y, S4_KNOWN, S4_LINE, S4U, S4U_SIDE |
| 5 | S5, S5R |
| 6 | S6, each round |
| 7 | S7, S_ASK, S_LIMIT, S_PULL, S_PULL_OFFER, S_WATCH, S_WATCHED |
| 8 | END |
