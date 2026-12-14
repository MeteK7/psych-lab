# CS3 walkthrough: plan (revision 2, 2026-12-13)

## What approving this plan authorizes
- **It authorizes three things, all written to `platform/docs/cs3-walkthrough/`:**
  1. **`script.md`:** every line and every branch of the experience in **revision 3** wording ([`cs3-reassessment.md`](cs3-reassessment.md) §5–§7), including:
     - the scope gate and its routes;
     - every starting-point list;
     - the hunch;
     - the two possibilities and the regret question;
     - all the reflections;
     - asking well, the time limit and the pull minute;
     - the ending;
     - the six given situations, as text.
  2. **`walkthrough.html`:** the plain clickable page (form A). It is one self-contained HTML file in the docs folder, outside the web app and the Lab, and it follows the script exactly (§2).
  3. **`note-sheet.md`:** one page for you and the psychologist (§3).
- **It does not authorize:**
  - any code in the platform, the web app or the Lab;
  - any change to the live exercise or to records, ratings or tracking;
  - any git action that changes the repository's state (files are left in the working tree);
  - AI attribution anywhere;
  - paid requests;
  - contacting or recruiting anyone;
  - preparing any of the later material in §5.
- **It waits for you:** you do the walkthrough first, on a real moment of your own; then the psychologist does the same. Then you decide what comes next. The questions in `cs3-reassessment.md` §11 stay open until you answer them. Until then the script uses its recommended defaults: two possibilities, and "about you" first when there's no hunch.

**§9 answers recorded:** Q1 is **form A**. Q2–Q6 wait until wider sessions are decided.

**Status (2026-12-13):** approved, and the three items are ready in [`cs3-walkthrough/`](cs3-walkthrough/): `script.md`, `walkthrough.html` and `note-sheet.md`.
- **Checked:**
  - every branch, by clicking;
  - a keyboard path, including the slider and Stop;
  - the full minute, and stopping early;
  - opened from disk in Edge at 1920×1080 and 1600×900: no network requests, no console errors, nothing in storage or cookies, and Copy works.
- **Next:** your own run.

---

## 1. What this first test is for
Two people with full knowledge of the aims (you, then the psychologist) each go through revision 3 once, on a real moment of their own. It's the cheapest way to find out:
- whether the conversation's **rhythm** works, or feels like a form;
- whether **the turn** happens: a move reshaped until you'd be glad of it either way, or the realisation that finding out is worth it;
- **what to change** before anyone outside the team sees it.

**What it can't show:** how people who don't know the aims respond. Both of you know what the turn is meant to be, so "did the turn happen?" will be generous, and "did it feel like a form?" is the more reliable signal. That's why outside sessions remain a later step (§5).

---

## 2. The clickable page (form A)
- **One file:** `platform/docs/cs3-walkthrough/walkthrough.html`, opened directly from disk in a browser (Edge or any other). Plain layout, readable type, nothing decorative.
- **Self-contained:** all styles and script live inside the file. It loads nothing from the internet: no fonts, libraries or images.
- **Nothing saved or sent:**
  - no network requests;
  - no cookies, local storage or session storage;
  - no form submission.

  Everything typed lives only in the open tab. Closing or reloading it erases everything.
- **Follows the script exactly:** one question at a time, answers carried forward, every branch reachable, and a "Back" on every step.
- **Keyboard:** everything can be done by keyboard, with visible focus.
- **Copying:** the ending offers "Copy" for the move, using the browser's clipboard, only when pressed.
- **Reviewer timing (local):**
  - the page notes how long each step took, in the open tab only;
  - after the ending, a closed "For the reviewer: time per step" section shows the list, for filling in the note sheet;
  - it isn't shown during the experience, and it is never saved.

  If you'd rather time it yourself, I leave it out.
- **No platform code:** no Angular, no Visual System and no shared components. It's throwaway test material, not a prototype of the build.
- **Not in the product:** "Go there" links to CS1 and "Plan your first step" are shown as text ("would open *Other ways to read it*"), because the page isn't part of the app.

---

## 3. The note sheet (one page)
**For each reviewer:**
- **Header:** date, who, and whether it was an own moment or a given one. No details of the moment.
- **Time per step:** from the page's reviewer section, or a stopwatch.

| Step | Time | Felt like a form here? (yes / a little / no, and a few words) |
|---|---|---|
| 1. What's on your mind (gate) | | |
| 2. The moment | | |
| 3. What you want to know, and your hunch | | |
| 4. Could what you have tell you? | | |
| 5. Your move | | |
| 6. Would you be glad? (each round) | | |
| 7. Reflection, reshaping, asking well or the time limit | | |
| 8. The ending | | |

- **Did the turn happen?** Pick one:
  - reshaped to a move I'd be glad of either way;
  - found that finding out was worth it;
  - my first move was already glad both ways;
  - no turn.

  Add a line on what it felt like.
- **Two possibilities:** did either feel wrong, or was something missing ("neither of these is it")? Yes / no, and a line.
- **What we'd change:** free text. This includes anything that felt pushy, placating, cold, unsafe or off, and any starting point you missed or would drop.

---

## 4. Order of work
1. **I write `script.md`** from revision 3, then **`walkthrough.html`** from the script, then **`note-sheet.md`**.
2. **I check the page myself:**
   - every branch is reachable;
   - it works with the keyboard;
   - it makes no network requests and stores nothing (checked in the browser's tools);
   - it reads correctly at 1920×1080 and 1600×900.

   I report what I checked.
3. **You do it** on a real moment of your own, and fill in the note sheet.
4. **The psychologist does the same**, and reviews the script's wording, the safety line and the pull minute (with a veto).
5. **You decide:**
   - revise revision 3;
   - move to wider sessions (§5);
   - or rethink.

   Any change to the script or page after your run is a new step, which you approve.

---

## 5. Later, not prepared now: sessions with people outside the team
Kept as an outline, to be planned and approved separately if you decide on wider sessions.

- **People:** 6–8 adults from outside the team, with a recent everyday moment of their own. At least two use the given situations instead. People in crisis, and heavy moments, are excluded.
- **A session** (about 30 minutes):
  1. consent and the safety line;
  2. the experience, silent and self-guided;
  3. a retrospective walk through their screens, with fixed neutral prompts;
  4. a transfer probe on a fresh moment with no app ("your flatmate has been quiet at breakfast two mornings running");
  5. seven fixed interview questions;
  6. the close.
- **Questions it would answer:**
  - worth it, for a reason of use;
  - not a form;
  - agency and transfer;
  - distinct from CS1;
  - neutral and safe, including the appeasement guard;
  - how often recognition happens, observed rather than assumed.
- **Material to prepare then:** consent text, session guide, observation sheet, findings template.
- **Decisions to make then** (former §9, Q2–Q6):
  - who facilitates and observes;
  - recording (notes only is recommended);
  - a follow-up a few days later;
  - whether notes are kept or deleted;
  - recruitment.
- **Decision rule then:**
  - build if worth it, agency and transfer hold, it doesn't feel like a form, and it's neutral and safe;
  - revise the rhythm if it feels like a form;
  - rethink the mechanism if it isn't worth it or there's no agency;
  - stop and fix first if neutrality or safety fails.
