# Beyond conversation: three concepts (2026-12-26)

**Two of the three are built as small, separate Lab prototypes.** "The world where you're right" is only an idea.

**All parked (2026-12-27).** Both prototypes stay in the Lab as they are, without further refinement, and the third isn't pursued as a separate experiment. The user's result for "How heavy is it?": "I was just moving object on a screen." Both started with a scene we invented and not with something the person had said. From now on, visual and interactive capabilities come out of a specific need in a conversation.

## "How heavy is it?" as built (2026-12-27, `/lab/how-heavy`)
1. **A morning.** You pull the curtain open. A kettle, a phone, a box, a letter and shoes stand on a shelf, all equally heavy. You pull one up, and make it heavier or lighter until it's right for you. The shelf bends with it. You can write on the box, so that one of the things is your own.
2. **An evening.** The things stand in the order you picked them up. You can change the order, or put something on the floor.
3. **The morning again.** Everything weighs what you gave it, and you can still change that.
4. **Both shelves, one above the other.** There's no question to answer. You can have another morning, or leave.

**What we were careful about**
- **The order changes no weight, and the page says so.** If something feels different, you noticed it yourself. Nothing changing is just as good an outcome.
- **Nothing has to come up.** The heaviest things can't be lifted at all, and leaving something is never treated as a failure.
- "Make everything light" and "Leave" are always there.
- Nothing is recorded, saved or sent, including what's written on the box.

**Not known yet**
- Whether it feels like weight in the hand, or only like a slow object.
- Whether it says something about starting things, or stays a pleasant toy. The second morning is the weakest point: if you change nothing there, little happens.
- After something heavy, the next thing may feel lighter just because of the contrast. That would come from the senses, not from the person's life.
- Without a mouse, the arrow keys work, but the pull is felt far less.

## "The same minute, twice" as built (2026-12-26, `/lab/same-minute`)
**First result (2026-12-27):** the user listened to both, followed a man's voice and then a woman's, and said it was "just following one voice and then another". The listening works, but it didn't connect to anything personal. It stays unchanged in the Lab.

**What's different from the text below**
- **The sound doesn't react to the mouse while you listen.** Turning the head would have changed the mix, and then nobody could say whether attention made the difference. Both times play one and the same recording. Moving closer to someone comes afterwards, and the page says that it changes the sound.
- **There are no trails of attention.** The mouse can't show what someone was listening to.
- **The page doesn't say what there was to hear.** It does say that hearing something a second time can make a difference too.
- **The voices are temporary:** they come with Windows, offline and free. The Turkish ones are all made from a single voice. `web/scripts/same-minute/build.py` makes the audio again, and uses recorded lines instead if there are any.
- **Better voices come later** (decided 2026-12-26). The first to try would be [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2): free, offline, English and Turkish, with voices and tone made from a description. It's a 5 GB download, needs about 9 GB of memory, and is untested here. The alternative is recording people.
- Someone who can't hear well can only read the words afterwards. That isn't the same experience yet.

**The test for each:** something has to happen that talking can't bring about. Each concept starts from a different limit of conversation.

| | What conversation can't do | What the person does |
|---|---|---|
| **1. The same minute, twice** | Tell you what you didn't notice | Listens |
| **2. The world where you're right** | Let you live through weeks of consequences | Changes a small world |
| **3. How heavy is it?** | Say what has no words | Feels and shapes |

All the people below are invented.

## 1. The same minute, twice
*A minute of sound that changes with what you listen for.*

**Who it's for:** someone who spends meetings, dinners or phone calls listening for one thing, such as disapproval.

**What it's like**
1. Deniz tells the Guide: *"At dinner with my partner's family I listen all evening for whether they're annoyed with me."* The Guide offers a minute of sound. Deniz puts on headphones.
2. The page goes almost dark. Five people sit at a dinner table around Deniz, each voice in its own place. There's cutlery, and rain at the window. **Moving the mouse turns Deniz's head:** what they face becomes clearer, and the rest falls back.
3. Deniz does what they always do, and listens for annoyance.
4. **The same recording plays again.** This time Deniz listens for anything else. On the left, someone asks for the recipe of the dish Deniz brought. It was there the first time too.
5. The table appears, with two faint trails: where Deniz's head went the first time, and the second.

One remark at the table really does sound irritated, and the page doesn't explain it. It never says that everyone likes Deniz.

**What they might gain**
- Not being told that attention is selective, but catching it happen.
- Something to use at the next dinner: for one minute, listen for something else.

**If it doesn't work:** Deniz hears everything the first time. That's a real answer too: then it isn't what they miss, and the Guide shouldn't suggest it is.

**How it adapts:** the second time can begin from the side they never turned to. Later there could be other places, such as a meeting or a phone call.

**What's known:** in a [listening study](https://repository.royalholloway.ac.uk/items/40b0a1fa-5051-b715-cb5d-9a00459ea083/8/Dalton_and_Fraenkel_accepted.pdf), people followed one conversation in a room of voices. In one version, 70% didn't notice a man walking through for 19 seconds saying "I'm a gorilla". In the others, 10 to 55% missed him. Practising with several sounds is also part of an existing method, and a [review](https://www.pubmed.gov/27129094/) tentatively supports it for anxiety and low mood. Neither shows that our minute would help anyone.

**Risks**
- **Watching for anger can be what keeps someone safe.** It must never be offered when someone is frightened of a person at home.
- It needs well-acted voices in both languages, and another way in for people who don't hear well.

## 2. The world where you're right
*You don't argue with a belief. You build the world in which it's true.*

**Who it's for:** someone living by a rule, such as *"If I say no, people stop counting on me."*

**What it's like**
1. A courtyard in the evening, seen from Deniz's window, with six lit windows around it. People come to the door and ask for things. Deniz says *yes* or *not this time*. A week passes in about ten seconds.
2. **At first the world follows the rule.** Every no darkens a window. Every yes keeps it lit, and Deniz's own light burns lower. It feels familiar.
3. Then Deniz gets the world in their hands. They can change how easily people take offence, how long they remember it, and whether they notice when Deniz's light is low. The page asks: **"What do people have to be like for your rule to be the best one?"**
4. Deniz tries things out, and weeks go by. The rule stops working as soon as people forget a no after a while. For it to win, nearly everyone must take offence at the first no and never forget.
5. The six windows wait, unnamed. Deniz thinks of real people. *My manager is like that. My sister isn't.*

**What they might gain**
- A belief becomes a condition: *it's true with my manager, and I've been using it with everyone.* This is the closest of the three to your central question: what works, in which circumstances, and when it doesn't.
- They may also find that their rule fits their life well. That counts just as much.

**How it adapts:** the Guide would suggest a starting world from the person's own sentence, and they correct it.

**What's known:** people misjudge effects that come slowly, and trying decisions in a small simulated world [reduced misunderstandings](https://www.frontiersin.org/articles/10.3389/fpsyg.2018.00299/full) about climate change in one set of experiments. In my short search I found nothing about personal beliefs. Playful simulations of trust already exist.

**Risks**
- **We'd write the rules of that world,** so it can look like proof when it's only an "if". This is the hardest of the three to do honestly.
- It can turn into a set of sliders with a moral. Our CS3 prototype "If it were true…" also started from a belief, and you found it felt like a worksheet. The difference has to be that the person changes the world and isn't led through questions.
- It isn't for relationships with control or fear, where saying no can be dangerous.

## 3. How heavy is it?
*An ordinary morning that you can feel in your hand.*

**Who it's for:** someone who can't explain why simple things are hard. *"I'm not lazy. I just can't get going, and I can't explain it."*

**What it's like**
1. A quiet room in the morning: a curtain, a phone, a kettle, shoes, a door. Deniz pulls the curtain with the mouse. It moves easily.
2. The phone hardly moves. **The mouse seems to have weight:** the phone lags behind, the sound gets duller, and the messages hum. The page asks only: *"Heavier than this, or lighter?"* Deniz pulls until it feels right. There are no numbers.
3. One thing after another gets its weight. Some turn out to be light, which Deniz hadn't expected.
4. Then the whole minute runs with those weights, and Deniz goes through it: phone, kettle, shoes, door. Afterwards they say: *"It's not the morning. It's the phone. Everything after it is heavy."*
5. If they like, they move the phone to after the shoes and go through the minute again. It may feel different, or not.

**What they might gain**
- A way to show something they've never managed to say, first to themselves.
- A more precise picture than "I can't get started", and perhaps one small thing to change.

**Later, and only as a separate decision:** letting someone close go through that minute. It could be the most valuable part, but research on simulated hallucinations urges care: [ten studies](https://openresearch.surrey.ac.uk/permalink/44SUR_INST/15d8lgh/alma99513451002346) found more empathy, but also a stronger wish to keep a distance.

**What's known:** changing how far things move with the mouse [changes how heavy they seem](https://repository.tudelft.nl/file/File_ce462742-da55-49a6-8743-474da2fc3841?preview=1). Moving pictures have been [tried as a way to describe pain](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6098242/). I found nothing that does this for everyday tasks.

**Risks**
- Giving weight to a bad morning could make it feel heavier. The person must be able to stop or make everything light at any time, and it isn't for someone in danger.
- The feeling might not come across. If it doesn't, nothing is left of the idea.
- It needs a room that looks good. Generating pictures automatically has failed us before, so I'd have few, simple objects drawn on purpose.

## Side by side

| | The same minute, twice | The world where you're right | How heavy is it? |
|---|---|---|---|
| **Understanding** | What I listen for decides what I hear | My rule holds here, not there | Which part is the hard one |
| **Something about yourself** | Strong: your own trail | Strong, if the world convinces | Strong, if the weight does |
| **To take with you** | Listen for something else, for a minute | When to use the rule, and with whom | One thing to move, or to show someone |
| **Can the outcome surprise us?** | Yes, each person hears differently | Less: we write the rules | Yes, it's their own morning |
| **Hardest part** | The voices | Staying honest | The feeling, and the look |
| **Needs AI** | No | Not for a first version | No |

## My recommendation
**Start with "The same minute, twice".** Something really happens to the person, nobody knows beforehand what they'll miss, and they can use it the same evening. "How heavy is it?" comes second. It's the most unusual, and its main question can be answered quickly: does the weight come across? "The world where you're right" is closest to your question, but I'd want one of the others to work before we try the hardest one.

**The smallest first step** would be one dinner table in the Lab: one minute, listened to twice. Before that, we'd have to decide where the voices come from: people we record, or AI voices, which would need their own approval.

## How they fit the platform
- **In the conversation:** the Guide may offer one when it fits, says why, and accepts a no. Afterwards you simply go on talking, and it learns what happened only if you tell it. How it would make that offer without changes to its frozen instruction still needs deciding.
- **On their own:** each could later stand in Try It too, without the Guide. The first would be the platform's first experience in the empty **Attention** area.
- **They don't repeat what we have.** "Other ways to read it" and "Not enough to go on" work with explanations, and "Change the camera angle" with distance. These three work with attention, consequences and effort.

**The safety rules don't change:** invented people only, no real testing, and none of these where there's a sign of danger, control or abuse.

---
**About the sources:** I checked the figures of the listening study in the paper itself. The rest I know only from abstracts and search summaries. By our own standard, none is ready to support on-screen text. All three concepts are design ideas, not proven methods.
