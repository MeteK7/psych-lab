# CS3 v6: improving the original (plan, 2026-12-15)

> **Approved for the Lab build (2026-12-15), with three amendments:** (1) in step 3 each ticked reading is its own small thought beside "You", the same size as the person's, instead of marks on one thought; (2) the step 5 sentence is EN "Your first reading may still be right. The question is what the facts alone can tell you." / TR "İlk yorumun yine de doğru olabilir. Asıl soru, olanların tek başına sana neyi söyleyebildiği."; (3) Turkish stays in the Lab only; internationalisation is handled later, separately. The text below is amended to match.

**What approving this authorizes:**
- a Lab version of CS3 v6 next to the current one, at `/lab/cs3-v6`, in English and Turkish;
- content `cs-not-enough.v6.json` and its Turkish twin, used by the Lab only;
- one optional addition to the CS3 picture: your reading as a thought beside "You".

**What it does not authorize:**
- any change to the live exercise (v5), its tests or the session page.

**What waits:** your try of both versions side by side, then a separate go-ahead to switch the live exercise.

## The five steps (same ids, same order)
| Step | Now | After |
|---|---|---|
| 1 `cs3_situation` | Safety line; pick one of six situations or "My own situation"; the picture of what happened | **Unchanged**, except the own-situation field asks for what was seen. EN: "Describe it in a few words: what did you see or hear? (Only you see this; it isn't saved.)" TR: "Birkaç kelimeyle anlat: ne gördün ya da duydun? (Bunu yalnızca sen görürsün; kaydedilmez.)" |
| 2 `cs3_first` | Picture; the situation; "What's your first thought about what it means? Pick the reading that's closest, or write your own:"; five readings; first certainty rating | Same, with a shorter question. EN: "What do you think it means? Pick the closest, or write your own:" TR: "Sence bu ne anlama geliyor? En yakın olanı seç ya da kendin yaz:" **New:** once a reading is picked, it appears in the picture as a thought beside "You" (below). The rating is unchanged |
| 3 `cs3_fit` | Look buttons (readings, 2nd format); facts box; tick boxes (3rd format); hint; own-reading form; Done, then a three-sentence note, then Next | **Readings once, as tick boxes.** The look buttons, the hint, Done and the note are removed. The box shows "What happened" / "What you thought" (TR "Ne oldu" / "Senin düşündüğün"). Under the list, one line that updates as you tick. EN: "What happened fits {n} readings, including yours." / with none ticked: "Only your reading fits, as you see it. It may be right." TR: "Olan, seninki de dahil {n} yoruma uyuyor." / "Sana göre yalnızca senin yorumun uyuyor. Doğru olabilir." Own field: "Add another reading (optional)" / "Başka bir yorum ekle (isteğe bağlı)" |
| 4 `cs3_find` | Picture; two explanatory sentences; "What will you do?"; four choices with follow-up lines | **The two sentences are removed.** The question, the four choices and their follow-ups are unchanged |
| 5 `cs3_after` | "In Step 2, this was your first reading…"; "You've now checked…"; second rating; "There's no right answer…"; after rating, the comparison and "This shows whether…"; two questions to keep | First reading, then the **unchanged** rating question. After rating: both answers on the same 0–10 line, "Before 8 · Now 6" / "Önce 8 · Şimdi 6", and one sentence: "Your first reading may still be right. The question is what the facts alone can tell you." / "İlk yorumun yine de doğru olabilir. Asıl soru, olanların tek başına sana neyi söyleyebildiği." Then one question to take away: "To take with you: What did I actually see, and what did I add?" / "Yanına al: Gerçekte ne gördüm, üstüne ne ekledim?" The plan link is unchanged |

The removed explanations ("There's no right answer…", "This shows whether…", "You're not choosing the right one…") move to "Why this exercise?", worded as now. No new claims.

**Why the second rating means something:** your two answers sit on the same line, beside the picture of what happened and your thought. You can see whether how sure you are matches how much what happened can show. It isn't a score; staying as sure is as valid as changing.

**Before and after** (one path: "A friend hasn't replied", three readings ticked, "I'll ask them"):

| | Now | After |
|---|---|---|
| Screens | 5 | 5 |
| Required clicks | 11 | 10 (Done is removed) |
| On-screen words | about 635 | about 430 |

## Your reading as a thought (4c)
The picture keeps its "What happened" panel exactly as it is now. When you pick a reading, a thought shape appears beside "You", with the reading's words in it:
- **Your own words never go into the picture.** If you write your own reading, the thought says "Your own reading" / "Senin yorumun".
- **Step 3:** each other reading you tick appears as its own small thought beside "You", the same size as yours. No thought is drawn larger or more prominent than another, and all stay outside the "What happened" panel.
- **Step 5:** the same picture, after the rating.

A Lab test checks that the "What happened" panel is identical whichever reading is chosen.

The scene gets an optional `thoughts` facet. With no thoughts, it draws exactly as `cs3.situation@1` does, so the live exercise is untouched until you switch it; with thoughts, it is `cs3.situation@2`. Your reading sits nearest "You", and every other reading has its own place, so ticking one never moves the others.

## Usage models
- **Today, CS3 runs only in Try it.** It is `experiment: null`: no reveal, no Test mode.
- **Try it keeps nothing**, only that the run happened: the step ids, a stopped step and which picture was drawn (`TRY_RESULT_KEYS`). That is the same in v6.
- **No CS3 ratings or choices are stored in any record today.** There are no n-of-1 CS3 results yet.
- **Personal and Organisational (M2, M3) aren't built.** When CS3 runs in a recording mode, it records the same keys as now: `scenario`, `first`, `cs3_certainty_pre`, `fits`, `own_added`, `something_else`, `choice`, `cs3_certainty_post`.
- **Nothing differs between the models** except what the sink keeps.

## Ids, version, records and tests
- **What stays the same:**
  - the step ids;
  - the result keys and the reading and choice ids;
  - both rating keys, with their wording, 0–10 scale and end labels;
  - the order of the steps.
- **What changes:**
  - the content version becomes `6`, recorded with each run as now;
  - `visual_source` names the new picture version once the live exercise switches.
- **Comparability:** nothing breaks it. There are no earlier CS3 records to compare with, and if CS3 joins an experiment, v6 would be its first version.
- **Tests:**
  - CS3 isn't in the experiment golden file, so no golden test is re-pinned;
  - when the live exercise switches (a separate step), its unit and browser tests are updated deliberately for the new text and the removed Done.

## How it's built
1. The v6 content in English and Turkish, plus the optional `thoughts` facet in the CS3 scene.
2. The Lab page `/lab/cs3-v6`: a switch between **Current (v5)** and **Improved (v6)**, and between English and Türkçe.
   - Both versions run the real five steps with a local runner, and nothing is saved or sent.
   - The current version is the live component, unchanged.
   - The live app is English-only today. Turkish exists in the Lab only.
3. Tests and checks:
   - the "What happened" panel is identical across readings;
   - no reading outweighs another;
   - the live v5 tests and picture baselines stay green;
   - a browser check of both versions at 1920×1080 and 1600×900.

**Turkish:** in the Lab only. Internationalisation of the live app is a later, separate piece of work.
