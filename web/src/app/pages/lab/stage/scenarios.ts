import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';
import { SceneElement } from '../../../shared/visual';
import { Box, STYLE, bubble, calendar, card, carries, chair, circle, dayPassing, desk, device, deviceDown, flag, laptop, line, parcel, person, progress, reachOffset, rect } from '../../../scenes/objects';
import { MEANINGS } from './semantic/meanings';
import { generatedScenario } from './semantic/generated';
import { StagePossibility, StageSpec } from './stage';

/**
 * Visual Lab, experimental (2026-11-30): two scenarios for the stage, each with its own prepared
 * scenes (the application's content layer), built from the same reusable objects and composed by
 * the same stage. Every possibility gets a scene of the same size and care: none is drawn more
 * vividly, more darkly or more prominently than another.
 */
export interface Scenario {
  id: string;
  name: string;
  spec: StageSpec;
  words: Record<string, string>;
  /** The possibility held from the start (in CS3, the first reading), and the others the viewer may tick. */
  first: string;
  /** When the scenes are generated from meaning (semantic/): the meaning they were drawn from. */
  meaning?: import('./semantic/depict').Meaning;
  /** When it came from free text (semantic/free-text.ts): the interpretation, step by step, and where its replies came from. */
  interpreted?: import('../interpret/pipeline').Interpreted;
  source?: 'fixture' | 'entered';
}

const floor = (b: Box) => b.y + b.h - 2;

// ---------- CS3 · A friend hasn't replied to your message for a day ----------

const NO_REPLY = CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === 'no_reply')!;
const r = (id: string) => NO_REPLY.readings.find((x) => x.id === id)!;

/** What happened: your phone, your message sent, a day gone by, and no reply where one would be. */
function noReplyObserved(b: Box): SceneElement[] {
  const cx = b.x + b.w / 2;
  const phone = device('phone', cx - 96, b.y + 38, 192, 316, ['observed'], 'Your phone: where it happened.');
  const s = phone.screen;
  return [
    ...dayPassing('day', cx - 128, cx + 128, b.y + 26, ['observed'], 'A day has gone by since you sent it.'),
    ...phone.els,
    circle('contact', s.x + 18, s.y + 18, 10, STYLE.person, ['observed'], 'Who you wrote to.'),
    rect('contact-name', s.x + 34, s.y + 14, 58, 8, 4, STYLE.plane, ['observed'], 'Their name, at the top of the conversation.'),
    line('divider', [s.x + 6, s.y + 36], [s.x + s.w - 6, s.y + 36], STYLE.hair, ['observed'], 'Where the conversation begins.'),
    ...bubble('sent', s.x + 34, s.y + 52, s.w - 46, 3, 'right', STYLE.key, ['observed'], 'Your message, sent.'),
    rect('sent-mark', s.x + s.w - 24, s.y + 112, 12, 3, 1.5, STYLE.ink, ['observed'], 'Sent.'),
    ...bubble('no-reply', s.x + 10, s.y + 134, 76, 2, 'left', STYLE.open, ['observed'], 'Where a reply would be: there isn’t one.'),
    rect('input', s.x + 8, s.y + s.h - 30, s.w - 16, 20, 10, STYLE.plane, ['observed'], 'Where you would write next.'),
  ];
}

const NO_REPLY_SCENES: Record<string, (b: Box) => SceneElement[]> = {
  // Their side: at a desk, work stacking up, the phone face down with your message waiting on it.
  busy: (b) => {
    const f = floor(b);
    return [
      ...chair('chair', b.x + 74, f, 52, ['busy'], 'Where they sit.'),
      ...person('them', b.x + 74, f - 2, 'seated', 1, ['busy'], 'Them, at work.'),
      ...desk('desk', b.x + 108, f, 240, 84, ['busy'], 'Their desk.'),
      ...laptop('laptop', b.x + 168, f - 84, 112, ['busy'], 'Work in front of them.'),
      ...deviceDown('their-phone', b.x + 300, f - 92, 36, ['busy'], 'Their phone, face down, your message waiting on it unseen.', true),
      ...card('task-1', b.x + 300, b.y + 20, 86, 34, STYLE.surface, ['busy'], 'One thing on their plate.'),
      ...card('task-2', b.x + 292, b.y + 62, 86, 34, STYLE.surface, ['busy'], 'Another.'),
      ...card('task-3', b.x + 306, b.y + 104, 86, 34, STYLE.surface, ['busy'], 'And another: a lot going on.'),
    ];
  },
  // Their side: they read it, and put the phone down without answering.
  dont_want: (b) => {
    const f = floor(b);
    const phone = device('their-phone', b.x + 150, b.y + 40, 96, 170, ['dont_want'], 'Their phone, your message open on it.');
    const s = phone.screen;
    return [
      ...person('them', b.x + 96, f, 'holding', 1.05, ['dont_want'], 'Them, holding the phone.'),
      ...phone.els,
      ...bubble('yours', s.x + 6, s.y + 14, s.w - 22, 3, 'left', STYLE.key, ['dont_want'], 'Your message, read.'),
      rect('reply-field', s.x + 6, s.y + s.h - 26, s.w - 12, 16, 8, STYLE.plane, ['dont_want'], 'The reply field: left empty.'),
    ];
  },
  // Their side: later, in a chair, a long reply written and kept to send when there is time.
  properly: (b) => {
    const f = floor(b);
    const phone = device('their-phone', b.x + 176, b.y + 8, 116, 216, ['properly'], 'Their phone.');
    const s = phone.screen;
    return [
      ...chair('chair', b.x + 74, f, 52, ['properly'], 'Where they sit, later.'),
      ...person('them', b.x + 74, f - 2, 'seated', 1, ['properly'], 'Them, taking their time.'),
      ...phone.els,
      ...bubble('yours', s.x + 6, s.y + 10, s.w - 30, 2, 'left', STYLE.key, ['properly'], 'Your message.'),
      ...bubble('draft', s.x + 18, s.y + 62, s.w - 26, 6, 'right', STYLE.intended, ['properly'], 'A long reply, written but not sent yet.'),
      circle('later', b.x + 330, b.y + 52, 16, STYLE.fine, ['properly'], 'Later, when there is time.'),
      line('later-hand-1', [b.x + 330, b.y + 52], [b.x + 330, b.y + 42], STYLE.fine, ['properly'], 'A clock: later.'),
      line('later-hand-2', [b.x + 330, b.y + 52], [b.x + 338, b.y + 56], STYLE.fine, ['properly'], 'A clock: later.'),
    ];
  },
  // Their side: they stop at something in your earlier message.
  bothered: (b) => {
    const f = floor(b);
    return [
      ...person('them', b.x + 84, f, 'standing', 1.05, ['bothered'], 'Them.'),
      ...bubble('earlier', b.x + 150, b.y + 30, 220, 4, 'left', STYLE.key, ['bothered'], 'Something you said earlier.'),
      rect('this-bit', b.x + 160, b.y + 30 + 10 + 12 + 7, 190, 3, 1.5, STYLE.ink, ['bothered'], 'The part that stayed with them.'),
    ];
  },
  // Their side: on the move; the notice came and went, and the phone went in a pocket.
  forgot: (b) => {
    const f = floor(b);
    return [
      line('street', [b.x, f - 1], [b.x + b.w, f - 1], STYLE.hair, ['forgot'], 'Out and about.'),
      ...card('notice', b.x + 30, b.y + 40, 150, 40, STYLE.open, ['forgot'], 'Your message as a notice: it came up, and went, unopened.'),
      circle('notice-mark', b.x + 176, b.y + 42, 5, STYLE.mark, ['forgot'], 'Unopened.'),
      ...person('them', b.x + 250, f, 'walking', 1.05, ['forgot'], 'Them, busy with something else.'),
      ...(carries('walking', 'bag') ? [] : parcel('bag', b.x + 290, f - 70, 30, ['forgot'], 'What they were carrying.')),
      rect('pocket', b.x + 240, f - 86, 10, 16, 3, STYLE.ink, ['forgot'], 'Their phone, in a pocket.'),
    ];
  },
  // Not yet named: someone, and nothing more is known.
  unnamed: (b) => [...person('someone', b.x + b.w / 2, floor(b), 'standing', 1.05, ['unnamed'], 'Something not yet thought of: left open.', true)],
};

function noReply(): Scenario {
  const c = CS_NOT_ENOUGH_V5;
  const possibilities: StagePossibility[] = [...NO_REPLY.readings.map((x) => x.id), 'unnamed'].map((id) => ({ id, caption: id, draw: NO_REPLY_SCENES[id] }));
  return {
    id: 'cs3-no-reply',
    name: `CS3 · ${NO_REPLY.text}`,
    first: 'dont_want',
    spec: { id: 'lab.stage.no-reply', theme: 'cognitive', observed: { heading: 'heading', caption: 'observed', draw: noReplyObserved }, possibilities, note: 'note' },
    words: {
      heading: c.fit.facts_label,
      observed: NO_REPLY.text,
      note: c.fit.note_always,
      unnamed: c.fit.something_else,
      ...Object.fromEntries(NO_REPLY.readings.map((x) => [x.id, x.text])),
    },
  };
}

// ---------- Project planning · The release slipped by a week (not psychology) ----------

/** What happened: the release on the calendar, where it was and where it is now, a week later. */
function releaseObserved(b: Box): SceneElement[] {
  const cal = calendar('calendar', b.x + 20, b.y + 40, b.w - 40, 250, 3, 5, ['observed'], 'The team’s calendar: three weeks.');
  const [wx, wy] = cal.cell(1, 4);
  const [nx, ny] = cal.cell(2, 4);
  return [...cal.els, ...flag('planned', wx - 8, wy + 22, 44, ['observed'], 'Where the release was.', true), ...flag('release', nx - 8, ny + 22, 44, ['observed'], 'Where the release is now: a week later.')];
}

const RELEASE_SCENES: Record<string, (b: Box) => SceneElement[]> = {
  // The board: the planned tasks, and more added during the sprint.
  scope: (b) => {
    const f = floor(b);
    return [
      rect('board', b.x + 150, b.y + 6, 170, f - b.y - 10, 10, STYLE.plane, ['scope'], 'The team’s board.'),
      ...[0, 1, 2].flatMap((k) => card(`planned-${k}`, b.x + 166, b.y + 20 + k * 40, 138, 32, STYLE.surface, ['scope'], 'A task planned for the sprint.')),
      ...[3, 4, 5].flatMap((k) => card(`added-${k}`, b.x + 166, b.y + 20 + k * 40, 138, 32, STYLE.key, ['scope'], 'A task added during the sprint.')),
      // Standing where their raised hand meets the board's edge.
      ...person('lead', b.x + 156 - reachOffset('pointing', 1.05)[0], f, 'pointing', 1.05, ['scope'], 'Someone adding work.'),
    ];
  },
  // The team at their desks, one place empty.
  absence: (b) => {
    const f = floor(b);
    const xs = [40, 130, 220, 310].map((x) => b.x + x);
    return [
      ...xs.flatMap((x, k) => chair(`chair-${k}`, x, f, 50, ['absence'], 'A place in the team.', k === 2)),
      // Three people, told apart (with prepared art) by hair and clothing; the fourth place empty.
      ...xs.flatMap((x, k) => person(`member-${k}`, x, f - 2, 'seated', 0.9, ['absence'], k === 2 ? 'Someone off sick: their place empty.' : 'Someone on the team.', k === 2, ([undefined, 'b', undefined, 'c'] as const)[k])),
    ];
  },
  // What the team waited for, arriving after it was due.
  dependency: (b) => {
    const f = floor(b);
    return [
      line('track', [b.x, f - 1], [b.x + b.w, f - 1], STYLE.fine, ['dependency'], 'The way it comes.'),
      line('due', [b.x + 210, f - 150], [b.x + 210, f], STYLE.intended, ['dependency'], 'When it was due.'),
      ...parcel('delivery', b.x + 320, f - 2, 52, ['dependency'], 'What the team needed: arriving after it was due.'),
      ...person('waiting', b.x + 120, f, 'standing', 1.05, ['dependency'], 'The team, waiting for it.'),
    ];
  },
  // Testing at a desk: each check taking longer than it was planned to.
  testing: (b) => {
    const f = floor(b);
    return [
      ...chair('chair', b.x + 70, f, 52, ['testing'], 'Where the tester sits.'),
      ...person('tester', b.x + 70, f - 2, 'seated', 1, ['testing'], 'Someone testing.'),
      ...desk('desk', b.x + 104, f, 160, 84, ['testing'], 'Their desk.'),
      ...laptop('laptop', b.x + 128, f - 84, 108, ['testing'], 'The tests, running.'),
      ...[0, 1, 2].flatMap((k) => progress(`check-${k}`, b.x + 196, b.y + 24 + k * 30, 110, 170 - k * 18, ['testing'], 'A check: planned this long (dashed), taking longer (solid).')),
    ];
  },
  unnamed: (b) => [...person('someone', b.x + b.w / 2, floor(b), 'standing', 1.05, ['unnamed'], 'Something not yet named: left open.', true)],
};

function release(): Scenario {
  const ids = ['scope', 'absence', 'dependency', 'testing', 'unnamed'];
  return {
    id: 'project-release',
    name: 'Project planning · The release slipped by a week.',
    first: 'scope',
    spec: { id: 'lab.stage.release', theme: 'action', observed: { heading: 'heading', caption: 'observed', draw: releaseObserved }, possibilities: ids.map((id) => ({ id, caption: id, draw: RELEASE_SCENES[id] })), note: 'note' },
    words: {
      heading: 'What happened',
      observed: 'The release slipped by a week.',
      note: 'These are possibilities, not information.',
      scope: 'The scope grew during the sprint.',
      absence: 'Someone on the team was off sick.',
      dependency: 'A dependency arrived late.',
      testing: 'Testing took longer than planned.',
      unnamed: 'Something not yet named',
    },
  };
}

export function scenarios(): Scenario[] {
  return [noReply(), release()];
}

/** The same situations, and one more, with every scene generated from meaning (semantic/). */
export function generatedScenarios(): Scenario[] {
  return MEANINGS.map(generatedScenario);
}
