import { CS_NOT_ENOUGH } from '../../../../../content';
import type { RepElement, Statement } from '../../../../shared/visual';
import { CASES } from '../../study/cases';
import type { Meaning, Reading } from './depict';

/**
 * Visual Lab, CS3 Stage 1a (2026-12-03): CS3's situations given as meaning only, for the in-place
 * composition (in-place.ts). The application's content layer: the words are CS3's reviewed wording,
 * by content key; nothing here is drawn by hand.
 *
 * "Your manager moves your weekly meeting without saying why", direction-neutral. The study's record
 * (P4, pages/lab/study/cases.ts) says the meeting moved *later*, as reported; the text doesn't say
 * that, so this meaning doesn't use P4's statements, and P4 is left as it is. What the text holds:
 * - the meeting had its usual place in the week (implied by "weekly");
 * - it is somewhere else now (reported by "moves"), and when that is isn't said, not even whether it
 *   is earlier or later: an open question, so it is drawn lifted out of the week's order;
 * - no reason was given (reported by "without saying why").
 * One thing the contract can't say without `shifts` (whose `later` is required): that the manager is
 * the one who moved it. The manager is present (the reason not given is theirs), but their moving it
 * isn't stated here. Reported in the review rather than worked around.
 */

const MOVED = CS_NOT_ENOUGH.situation.scenarios.find((s) => s.id === 'meeting_moved')!;
const P4 = CASES.find((c) => c.id === 'P4')!;

const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const possible = (id: string, say: Statement['say'], extra: Partial<Statement> = {}): Statement => ({ id, say, commitment: 'possible', basis: 'what this reading would mean', ...extra });

const readings: Record<string, Reading> = {
  // "Something else had to go in that slot": something in the place it left.
  slot: {
    elements: [el('other', 'process')],
    looks: { other: 'entry' },
    statements: [possible('s1', { p: 'located-in', what: 'other', place: 'usual' }, { phases: ['after'] })],
    origin: 'content',
  },
  // "Something bad is coming for me": something not yet known, waiting for you. What it is isn't
  // drawn (the reading doesn't say), and nothing makes it darker or larger than any other reading.
  bad_coming: {
    elements: [el('something', 'process')],
    looks: { something: 'entry' },
    statements: [possible('c1', { p: 'waiting', what: 'something', for: 'own' })],
    origin: 'content',
  },
  // "They want a time when they can give it proper attention": where it is now has more room than
  // where it was. Their wanting it isn't drawn: only the room.
  attention: {
    elements: [],
    statements: [possible('t1', { p: 'exceeds', a: 'elsewhere', b: 'usual', aspect: 'room' })],
    origin: 'content',
  },
  // "They're under pressure from above": someone above them, sending things their way.
  pressure: {
    elements: [el('above_them', 'presence'), el('demands', 'process', { count: 'several' })],
    looks: { above_them: 'figure', demands: 'entry' },
    statements: [possible('p1', { p: 'above', a: 'above_them', b: 'manager' }), possible('p2', { p: 'sends', from: 'above_them', item: 'demands', to: 'manager' })],
    origin: 'content',
  },
  // "My project isn't their priority this week": other things come first.
  priority: {
    elements: [el('others', 'process', { count: 'several' })],
    looks: { others: 'entry' },
    statements: [possible('r1', { p: 'precedes', a: 'others', b: 'meeting' })],
    origin: 'content',
  },
  // Something not yet thought of: left open.
  unnamed: { elements: [el('anyone', 'presence')], statements: [], origin: 'content' },
};

export const MEETING_MOVED: Meaning = {
  id: 'meaning.meeting-moved',
  name: `CS3 · ${MOVED.text}`,
  theme: 'cognitive',
  rep: {
    v: 1,
    id: 'meeting-moved',
    elements: [el('own', 'presence', { own: true }), el('manager', 'presence'), el('meeting', 'process'), el('days', 'place'), el('usual', 'place'), el('elsewhere', 'place')],
    statements: [
      { id: 'm1', say: { p: 'located-in', what: 'meeting', place: 'usual' }, commitment: 'implied', phases: ['before'], basis: '“your weekly meeting”: it has its usual place in the week' },
      { id: 'm2', say: { p: 'located-in', what: 'meeting', place: 'elsewhere' }, commitment: 'reported', phases: ['after'], basis: '“moves your weekly meeting”: it is somewhere else now' },
      { id: 'm3', say: { p: 'part-of', part: 'usual', whole: 'days' }, commitment: 'implied', basis: '“weekly”: its usual place is one of the week’s' },
      { id: 'm4', say: { p: 'exchange-absent', kind: 'reason', from: 'manager', to: 'own' }, commitment: 'reported', basis: '“without saying why”' },
      { id: 'q1', say: { p: 'question', about: 'm2', asks: 'cause' }, commitment: 'unknown', basis: 'stated as not said' },
      { id: 'q2', say: { p: 'question', about: 'elsewhere', asks: 'time' }, commitment: 'unknown', basis: 'when it is now isn’t said: not even whether earlier or later' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: [...MOVED.readings.map((r) => r.id), 'unnamed'], origin: 'content' }, commitment: 'possible', basis: 'reviewed readings (cs-not-enough v4)' },
    ],
    time: { phases: ['before', 'after'] },
    facets: {},
  },
  looks: { own: 'figure', manager: 'figure', meeting: 'entry', days: 'sequence', usual: 'cell', elsewhere: 'cell' },
  readings,
  first: MOVED.readings[0].id,
  words: {
    heading: CS_NOT_ENOUGH.fit.facts_label,
    observed: MOVED.text,
    note: CS_NOT_ENOUGH.fit.note_always,
    unnamed: CS_NOT_ENOUGH.fit.something_else,
    ...Object.fromEntries(MOVED.readings.map((r) => [r.id, r.text])),
    // Names on the figures: the representation study's words for this situation (P4).
    'el.own': P4.words['own'],
    'el.manager': P4.words['manager'],
    // DRAFT, for review: the text alternative's description of what happened, as drawn.
    'alt.event': 'The meeting’s usual day in the week is left empty, and the meeting is drawn lifted above the week, neither earlier nor later.',
  },
};

/**
 * "In a group chat, your suggestion gets no reactions." What the text holds:
 * - you sent a suggestion to the group (reported: "your suggestion", "in a group chat");
 * - it is in the conversation (reported: "in a group chat");
 * - the group gave it no reactions (reported: "gets no reactions"); the group is several people, how
 *   many isn't said.
 * Why isn't said: an open question, and CS3's readings are its possible answers. No contract change:
 * `sends`, `located-in`, `reacts` with kind `none`, and a count on the group.
 *
 * What each reading can be drawn as, without showing anyone's mind (Q3): only what would be the case
 * around the conversation. "Bad idea" and "agree" are about what people think: neither thought is
 * drawn, only what the reading says besides it (something held back; some of them).
 */
const NO_REACTIONS = CS_NOT_ENOUGH.situation.scenarios.find((s) => s.id === 'no_reactions')!;

const quietReadings: Record<string, Reading> = {
  // "It got buried and people haven't really read it": later messages push it out of view. Not
  // reading it is a state of mind, not drawn.
  buried: {
    elements: [el('later', 'process', { count: 'several' })],
    looks: { later: 'bubble' },
    statements: [possible('b1', { p: 'displaced', what: 'suggestion', by: 'later' })],
    origin: 'content',
  },
  // "They think it's a bad idea but don't want to say so": something held back by them. What they
  // think isn't drawn: only that something isn't said.
  bad_idea: {
    elements: [],
    statements: [possible('d1', { p: 'exchange-absent', kind: 'view', from: 'group', to: 'own' })],
    origin: 'content',
  },
  // "Everyone's waiting for someone else to answer": an answer in the conversation that nobody gives yet.
  waiting: {
    elements: [el('answer', 'process')],
    looks: { answer: 'bubble' },
    statements: [possible('w1', { p: 'waiting', what: 'group', for: 'answer' })],
    origin: 'content',
  },
  // "It wasn't clear what I was suggesting": how it was put, unclear. (A question can only be held as
  // unknown, so this is a feature of the suggestion, possibly: `form`.)
  unclear: {
    elements: [],
    statements: [possible('u1', { p: 'form', what: 'suggestion', feature: 'unclear' })],
    origin: 'content',
  },
  // "Some people agree but didn't think to react": some of the group. Agreeing isn't drawn.
  agree: {
    elements: [el('some', 'presence', { count: 'several' })],
    looks: { some: 'figure' },
    statements: [possible('g1', { p: 'part-of', part: 'some', whole: 'group' })],
    origin: 'content',
  },
  unnamed: { elements: [el('anyone', 'presence')], statements: [], origin: 'content' },
};

export const NO_REACTIONS_MEANING: Meaning = {
  id: 'meaning.no-reactions',
  name: `CS3 · ${NO_REACTIONS.text}`,
  theme: 'cognitive',
  rep: {
    v: 1,
    id: 'no-reactions',
    elements: [el('own', 'presence', { own: true }), el('group', 'presence', { count: 'several' }), el('suggestion', 'process'), el('thread', 'place')],
    statements: [
      { id: 'n1', say: { p: 'sends', from: 'own', item: 'suggestion', to: 'group' }, commitment: 'reported', basis: '“your suggestion”, “in a group chat”: you put it to the group' },
      { id: 'n2', say: { p: 'located-in', what: 'suggestion', place: 'thread' }, commitment: 'reported', basis: '“in a group chat”' },
      { id: 'n3', say: { p: 'reacts', who: 'group', to: 'n1', kind: 'none' }, commitment: 'reported', basis: '“gets no reactions”' },
      { id: 'q1', say: { p: 'question', about: 'n3', asks: 'cause' }, commitment: 'unknown', basis: 'why isn’t said' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: [...NO_REACTIONS.readings.map((r) => r.id), 'unnamed'], origin: 'content' }, commitment: 'possible', basis: 'reviewed readings (cs-not-enough v4)' },
    ],
    time: { phases: [] },
    facets: {},
  },
  looks: { own: 'figure', group: 'figure', suggestion: 'bubble', thread: 'thread' },
  readings: quietReadings,
  first: NO_REACTIONS.readings[0].id,
  words: {
    heading: CS_NOT_ENOUGH.fit.facts_label,
    observed: NO_REACTIONS.text,
    note: CS_NOT_ENOUGH.fit.note_always,
    unnamed: CS_NOT_ENOUGH.fit.something_else,
    ...Object.fromEntries(NO_REACTIONS.readings.map((r) => [r.id, r.text])),
    // DRAFT names on the figures, for review: CS3's content has none for this situation.
    'el.own': P4.words['own'],
    'el.group': 'The group',
    // The mark by something whose form is unclear ("It wasn't clear what I was suggesting"), in place;
    // the side-by-side baseline names a feature with a word instead (`ft.`), here the same mark.
    'mark.unclear': '?',
    'ft.unclear': '?',
    // DRAFT, for review: the text alternative's description of what happened, as drawn.
    'alt.event': 'Between you and the group, your suggestion sits in the conversation, and the place where reactions to it would be is empty.',
  },
};

/**
 * The person's own step after CS3's "Can you find out?", as content to draw at their side: what they
 * would do, never an outcome. Each is held as possible (a step not yet taken), and none says anything
 * about the explanations. "Leave" adds nothing. `other`: who they would ask.
 */
export function findSteps(other: string): Readonly<Record<string, Reading>> {
  return {
    ask: {
      elements: [el('asking', 'process')],
      looks: { asking: 'bubble' },
      statements: [possible('x1', { p: 'sends', from: 'own', item: 'asking', to: other }, { basis: 'their own step: to ask' })],
      origin: 'content',
    },
    check: {
      elements: [el('own_screen', 'object')],
      looks: { own_screen: 'handheld' },
      statements: [possible('x2', { p: 'holds', who: 'own', what: 'own_screen' }, { basis: 'their own step: to check something themselves' })],
      origin: 'content',
    },
    wait: {
      elements: [el('later_on', 'process')],
      looks: { later_on: 'clock' },
      statements: [possible('x3', { p: 'waiting', what: 'own', for: 'later_on' }, { basis: 'their own step: to wait' })],
      origin: 'content',
    },
    leave: { elements: [], statements: [], origin: 'content' },
  };
}

/**
 * Stage 1c (2026-12-03): CS3's other four situations, through the same mechanisms. What each reading can
 * be drawn as, without showing anyone's mind (Q3): only what would be the case around what happened.
 * Where two readings can't be told apart without inventing something, they are drawn alike and the
 * caption carries the difference (listed in `alike` on each scene, with why).
 */
const scenario = (id: string) => CS_NOT_ENOUGH.situation.scenarios.find((s) => s.id === id)!;
const open: Reading = { elements: [el('anyone', 'presence')], statements: [], origin: 'content' };
const wordsOf = (sc: ReturnType<typeof scenario>, extra: Record<string, string>) => ({
  heading: CS_NOT_ENOUGH.fit.facts_label,
  observed: sc.text,
  note: CS_NOT_ENOUGH.fit.note_always,
  unnamed: CS_NOT_ENOUGH.fit.something_else,
  ...Object.fromEntries(sc.readings.map((r) => [r.id, r.text])),
  'el.own': P4.words['own'],
  ...extra,
});
const alternatives = (sc: ReturnType<typeof scenario>): Statement => ({
  id: 'a1',
  say: { p: 'alternatives', question: 'q1', options: [...sc.readings.map((r) => r.id), 'unnamed'], origin: 'content' },
  commitment: 'possible',
  basis: 'reviewed readings (cs-not-enough v4)',
});

/**
 * "A friend hasn't replied to your message for a day." What the text holds: you sent a message to a
 * friend (reported), in your conversation (implied by "your message"), and no reply came (reported). How
 * long ("for a day") is left to the words: nothing in the picture would say a day rather than an hour.
 */
const NO_REPLY = scenario('no_reply');
export const NO_REPLY_MEANING: Meaning = {
  id: 'meaning.no-reply',
  name: `CS3 · ${NO_REPLY.text}`,
  theme: 'cognitive',
  rep: {
    v: 1,
    id: 'no-reply',
    elements: [el('own', 'presence', { own: true }), el('friend', 'presence'), el('message', 'process'), el('chat', 'place')],
    statements: [
      { id: 'n1', say: { p: 'sends', from: 'own', item: 'message', to: 'friend' }, commitment: 'reported', basis: '“your message”, to a friend' },
      { id: 'n2', say: { p: 'located-in', what: 'message', place: 'chat' }, commitment: 'implied', basis: 'a message to a friend sits in your conversation' },
      { id: 'n3', say: { p: 'reacts', who: 'friend', to: 'n1', kind: 'none' }, commitment: 'reported', basis: '“hasn’t replied”' },
      { id: 'q1', say: { p: 'question', about: 'n3', asks: 'cause' }, commitment: 'unknown', basis: 'why isn’t said' },
      alternatives(NO_REPLY),
    ],
    time: { phases: [] },
    facets: {},
  },
  looks: { own: 'figure', friend: 'figure', message: 'bubble', chat: 'thread' },
  readings: {
    // "They've got a lot going on right now": other things of theirs, first.
    busy: { elements: [el('things', 'process', { count: 'several' })], looks: { things: 'entry' }, statements: [possible('b1', { p: 'precedes', a: 'things', b: 'message' })], origin: 'content' },
    // "They don't want to talk to me": not wanting isn't drawn; only something held back on their side.
    dont_want: { elements: [], statements: [possible('d1', { p: 'exchange-absent', kind: 'reply', from: 'friend', to: 'own' })], origin: 'content' },
    // "They want to reply properly when they have time": a later time, on their side.
    properly: { elements: [el('their_time', 'process')], looks: { their_time: 'clock' }, statements: [possible('p1', { p: 'waiting', what: 'friend', for: 'their_time' })], origin: 'content' },
    // "Something I said bothered them a bit": something about the message itself. Being bothered isn't drawn.
    bothered: { elements: [], statements: [possible('o1', { p: 'form', what: 'message', feature: 'bothered' })], origin: 'content' },
    // "They saw it at a bad moment and forgot": later things pushed it out of view. Forgetting isn't drawn.
    forgot: { elements: [el('later', 'process', { count: 'several' })], looks: { later: 'bubble' }, statements: [possible('f1', { p: 'displaced', what: 'message', by: 'later' })], origin: 'content' },
    unnamed: open,
  },
  first: NO_REPLY.readings[0].id,
  words: wordsOf(NO_REPLY, {
    // DRAFT names and text alternative, for review.
    'el.friend': 'Friend',
    // The baseline's word for the feature (DRAFT); in place it has no mark of its own: the ring alone.
    'ft.bothered': 'bothered them',
    'alt.event': 'Between you and your friend, your message sits in the conversation, and the place where a reply would be is empty.',
  }),
};

/**
 * "A classmate walks past you without saying hello." What the text holds: the classmate passed you,
 * walking (reported), and gave no greeting (reported). No contract change: `passes`, with them as the
 * one moving, and `exchange-absent`.
 */
const NO_HELLO = scenario('no_hello');
export const NO_HELLO_MEANING: Meaning = {
  id: 'meaning.no-hello',
  name: `CS3 · ${NO_HELLO.text}`,
  theme: 'cognitive',
  rep: {
    v: 1,
    id: 'no-hello',
    elements: [el('own', 'presence', { own: true }), el('classmate', 'presence')],
    statements: [
      { id: 'h1', say: { p: 'passes', a: 'classmate', b: 'own', mover: 'classmate' }, commitment: 'reported', basis: '“walks past you”' },
      { id: 'h2', say: { p: 'exchange-absent', kind: 'greeting', from: 'classmate', to: 'own' }, commitment: 'reported', basis: '“without saying hello”' },
      { id: 'q1', say: { p: 'question', about: 'h2', asks: 'cause' }, commitment: 'unknown', basis: 'why isn’t said' },
      alternatives(NO_HELLO),
    ],
    time: { phases: [] },
    facets: {},
  },
  looks: { own: 'figure', classmate: 'figure' },
  readings: {
    // "They didn't see me": nothing passed between you. Seeing isn't drawn.
    didnt_see: { elements: [], statements: [possible('s1', { p: 'apart', a: 'classmate', b: 'own' })], origin: 'content' },
    // "They don't like me": not liking isn't drawn; only something held back on their side.
    dont_like: { elements: [], statements: [possible('l1', { p: 'exchange-absent', kind: 'regard', from: 'classmate', to: 'own' })], origin: 'content' },
    // "They were caught up in their own thoughts": a state of mind. What it would mean around you is the
    // same as for "didn't see me": nothing passed between you. Drawn alike; the caption tells them apart.
    lost_thought: { elements: [], statements: [possible('t1', { p: 'apart', a: 'classmate', b: 'own' })], origin: 'content' },
    // "They're a bit annoyed with me about something": something they hold (the "something" is theirs). Annoyance isn't drawn.
    annoyed: { elements: [el('matter', 'object')], statements: [possible('a2', { p: 'holds', who: 'classmate', what: 'matter' })], origin: 'content' },
    // "They felt awkward and weren't sure whether to say hi": a moment, held, on their side. Feeling awkward isn't drawn.
    awkward: { elements: [el('moment', 'process')], looks: { moment: 'clock' }, statements: [possible('w1', { p: 'waiting', what: 'classmate', for: 'moment' })], origin: 'content' },
    unnamed: open,
  },
  first: NO_HELLO.readings[0].id,
  words: wordsOf(NO_HELLO, {
    'el.classmate': 'Classmate',
    'alt.event': 'Your classmate has walked past you and is walking on; beside them, the place of a hello, empty.',
  }),
};

/**
 * Written on your work by a teacher: "Come and see me after class" (on your assignment), and "Interesting,
 * but is this the right question?" (on your essay). What the texts hold: the work is yours (implied), the
 * teacher wrote a note on it (reported), and it came back to you (implied). What the note says is left to
 * the words: the quote isn't a question the scene holds as unknown, so S12's `question` isn't used for it.
 */
const onYourWork = (id: string, work: string, note: string) => ({
  elements: [el('own', 'presence', { own: true }), el('teacher', 'presence'), el(work, 'place'), el(note, 'process')],
  statements: [
    { id: 'w1', say: { p: 'sends', from: 'teacher', item: note, to: 'own' }, commitment: 'reported', basis: 'the teacher writes it to you' } as Statement,
    { id: 'w2', say: { p: 'located-in', what: note, place: work }, commitment: 'reported', basis: 'written on your work' } as Statement,
    { id: 'q1', say: { p: 'question', about: 'w1', asks: 'cause' }, commitment: 'unknown', basis: 'what it means isn’t said' } as Statement,
    alternatives(scenario(id)),
  ],
});

const TEACHER = scenario('teacher_note');
const teacherRep = onYourWork('teacher_note', 'assignment', 'note');
export const TEACHER_NOTE_MEANING: Meaning = {
  id: 'meaning.teacher-note',
  name: `CS3 · ${TEACHER.text}`,
  theme: 'cognitive',
  rep: { v: 1, id: 'teacher-note', ...teacherRep, time: { phases: [] }, facets: {} },
  looks: { own: 'figure', teacher: 'figure', assignment: 'page', note: 'note' },
  readings: {
    // "They'd rather explain feedback in person than in writing": said to you, in person. Preferring isn't drawn.
    in_person: { elements: [el('talk', 'process')], looks: { talk: 'bubble' }, statements: [possible('i1', { p: 'sends', from: 'teacher', item: 'talk', to: 'own' })], origin: 'content' },
    // "It's bad news about my grade": about the work as a whole. "Bad" isn't drawn, so no picture is darker than another.
    bad_grade: { elements: [], statements: [possible('g1', { p: 'form', what: 'assignment', feature: 'grade' })], origin: 'content' },
    // "They're asking several students to come by": the same note, to others too.
    several: { elements: [el('others', 'presence', { count: 'several' }), el('notes', 'process', { count: 'several' })], statements: [possible('v1', { p: 'sends', from: 'teacher', item: 'notes', to: 'others' })], origin: 'content' },
    // "There's something I need to fix before it's final": a part of the work.
    fix: { elements: [el('to_fix', 'process')], statements: [possible('x1', { p: 'part-of', part: 'to_fix', whole: 'assignment' })], origin: 'content' },
    // "They liked something and want to talk about it": a part of the work, too. Whether it was liked or
    // needs fixing is an evaluation, not drawn: alike with "fix", the caption tells them apart.
    liked: { elements: [el('liked_part', 'process')], statements: [possible('k1', { p: 'part-of', part: 'liked_part', whole: 'assignment' })], origin: 'content' },
    unnamed: open,
  },
  first: TEACHER.readings[0].id,
  words: wordsOf(TEACHER, {
    'el.teacher': 'Teacher',
    'ft.grade': 'the grade',
    'alt.event': 'Between you and your teacher, your assignment, with their note written on it.',
  }),
};

const ESSAY = scenario('essay_comment');
const essayRep = onYourWork('essay_comment', 'essay', 'comment');
export const ESSAY_COMMENT_MEANING: Meaning = {
  id: 'meaning.essay-comment',
  name: `CS3 · ${ESSAY.text}`,
  theme: 'cognitive',
  rep: { v: 1, id: 'essay-comment', ...essayRep, time: { phases: [] }, facets: {} },
  looks: { own: 'figure', teacher: 'figure', essay: 'page', comment: 'note' },
  readings: {
    // "They had a lot to mark, so the comment is short": a pile of others' work waiting for them.
    marking: { elements: [el('pile', 'process', { count: 'several' })], looks: { pile: 'entry' }, statements: [possible('m1', { p: 'waiting', what: 'pile', for: 'teacher' })], origin: 'content' },
    // "The whole essay misses the point": about the essay as a whole.
    all_wrong: { elements: [], statements: [possible('a1x', { p: 'form', what: 'essay', feature: 'whole' })], origin: 'content' },
    // "They found it interesting enough to challenge": more said to you about it. Finding it interesting isn't drawn.
    challenge: { elements: [el('talk', 'process')], looks: { talk: 'bubble' }, statements: [possible('c1', { p: 'sends', from: 'teacher', item: 'talk', to: 'own' })], origin: 'content' },
    // "That's how this teacher pushes everyone": the same to others too.
    pushes: { elements: [el('others', 'presence', { count: 'several' }), el('same', 'process', { count: 'several' })], statements: [possible('p1', { p: 'sends', from: 'teacher', item: 'same', to: 'others' })], origin: 'content' },
    // "My question needs sharpening": one part of the essay (where it starts: its question).
    sharpen: { elements: [el('question_part', 'process')], statements: [possible('s1', { p: 'part-of', part: 'question_part', whole: 'essay' })], origin: 'content' },
    unnamed: open,
  },
  first: ESSAY.readings[0].id,
  words: wordsOf(ESSAY, {
    'el.teacher': 'Teacher',
    'ft.whole': 'all of it',
    'alt.event': 'Between you and your teacher, your essay, with their comment written on it.',
  }),
};

/** The meeting's steps, as before. */
export const FIND_STEPS = findSteps('manager');

/**
 * CS3's situations the Lab draws, each with its meaning and the steps that go with it, in CS3's order.
 * `alike`: readings drawn the same on purpose, because telling them apart would mean drawing a mind
 * (Q3); their captions tell them apart.
 */
export const CS3_SCENES: readonly { id: string; meaning: Meaning; steps: Readonly<Record<string, Reading>>; alike?: readonly (readonly [string, string])[] }[] = [
  { id: 'teacher_note', meaning: TEACHER_NOTE_MEANING, steps: findSteps('teacher'), alike: [['fix', 'liked']] },
  { id: 'no_reply', meaning: NO_REPLY_MEANING, steps: findSteps('friend') },
  { id: 'meeting_moved', meaning: MEETING_MOVED, steps: FIND_STEPS },
  { id: 'no_reactions', meaning: NO_REACTIONS_MEANING, steps: findSteps('group') },
  { id: 'essay_comment', meaning: ESSAY_COMMENT_MEANING, steps: findSteps('teacher') },
  { id: 'no_hello', meaning: NO_HELLO_MEANING, steps: findSteps('classmate'), alike: [['didnt_see', 'lost_thought']] },
];
