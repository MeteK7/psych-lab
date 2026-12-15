import { CS_NOT_ENOUGH_V5 } from '../../../../../content/cs-not-enough-v5';
import type { RepElement, Statement } from '../../../../shared/visual';
import { CASES } from '../../study/cases';
import { Meaning } from './depict';

/**
 * Visual Lab, experimental (2026-12-01): three situations given as meaning only, for the generator
 * (depict.ts). No coordinates, no shapes, no poses: elements, statements held as reported, implied,
 * possible, inferred or unknown, how each element looks (an open word), and each reading's own
 * possible statements. The application's content layer; the words are content keys.
 *
 * 1. CS3's unanswered message: what happened is the representation study's own (case P3), reused as
 *    it is; the five reviewed readings get their own statements here.
 * 2. A release that slipped (project planning): unrelated to CS3, the stage's second situation.
 * 3. A parcel that hasn't arrived: written only as meaning, never hand-composed, to see the rules
 *    meet a situation they weren't shaped on (one of its looks, a door, has no picture: a stand-in).
 */

const possible = (id: string, say: Statement['say'], basis = 'what this reading would mean'): Statement => ({ id, say, commitment: 'possible', basis });
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });

// ---------- 1. CS3 · A friend hasn't replied to your message for a day ----------

const NO_REPLY = CS_NOT_ENOUGH_V5.situation.scenarios.find((s) => s.id === 'no_reply')!;
const P3 = CASES.find((c) => c.id === 'P3')!;

const noReply: Meaning = {
  id: 'meaning.no-reply',
  name: `CS3 · ${NO_REPLY.text}`,
  theme: 'cognitive',
  rep: P3.rep,
  looks: { own: 'figure', friend: 'figure', message: 'bubble', reply: 'bubble' },
  first: 'dont_want',
  readings: {
    busy: {
      elements: [el('desk', 'place'), el('work', 'object'), el('their_screen', 'object'), el('tasks', 'object', { count: 'many' })],
      looks: { desk: 'desk', work: 'laptop', their_screen: 'handheld', tasks: 'card' },
      statements: [
        possible('b1', { p: 'located-in', what: 'friend', place: 'desk' }),
        possible('b2', { p: 'located-in', what: 'work', place: 'desk' }),
        possible('b3', { p: 'located-in', what: 'their_screen', place: 'desk' }),
        possible('b4', { p: 'apart', a: 'friend', b: 'their_screen' }),
        possible('b5', { p: 'located-in', what: 'message', place: 'their_screen' }),
        possible('b6', { p: 'waiting', what: 'message', for: 'friend' }),
        possible('b7', { p: 'waiting', what: 'tasks', for: 'friend' }),
      ],
    },
    dont_want: {
      elements: [el('their_screen', 'object')],
      looks: { their_screen: 'handheld' },
      statements: [
        possible('d1', { p: 'holds', who: 'friend', what: 'their_screen' }),
        possible('d2', { p: 'located-in', what: 'message', place: 'their_screen' }),
        possible('d3', { p: 'receives', who: 'friend', item: 'message' }),
        possible('d4', { p: 'exchange-absent', kind: 'reply', from: 'friend', to: 'own' }),
      ],
    },
    properly: {
      elements: [el('seat', 'place'), el('their_screen', 'object'), el('later', 'object')],
      looks: { seat: 'seat', their_screen: 'handheld', later: 'clock' },
      statements: [
        possible('p1', { p: 'located-in', what: 'friend', place: 'seat' }),
        possible('p2', { p: 'located-in', what: 'message', place: 'their_screen' }),
        possible('p3', { p: 'receives', who: 'friend', item: 'message' }),
        possible('p4', { p: 'located-in', what: 'reply', place: 'their_screen' }),
        possible('p5', { p: 'waiting', what: 'reply', for: 'later' }),
      ],
    },
    bothered: {
      elements: [el('earlier', 'object'), el('the_part', 'object')],
      looks: { earlier: 'bubble', the_part: 'mark' },
      statements: [
        possible('o1', { p: 'receives', who: 'friend', item: 'earlier' }),
        possible('o2', { p: 'part-of', part: 'the_part', whole: 'earlier' }),
      ],
    },
    forgot: {
      elements: [el('notice', 'object'), el('their_screen', 'object')],
      looks: { notice: 'notice', their_screen: 'handheld' },
      statements: [
        possible('f1', { p: 'passes', a: 'friend', b: 'notice', mover: 'friend' }),
        possible('f2', { p: 'waiting', what: 'notice', for: 'friend' }),
        possible('f3', { p: 'located-in', what: 'their_screen', place: 'friend' }),
      ],
    },
    unnamed: { elements: [el('anyone', 'presence')], statements: [] },
  },
  words: {
    heading: CS_NOT_ENOUGH_V5.fit.facts_label,
    observed: NO_REPLY.text,
    note: CS_NOT_ENOUGH_V5.fit.note_always,
    unnamed: CS_NOT_ENOUGH_V5.fit.something_else,
    ...Object.fromEntries(NO_REPLY.readings.map((x) => [x.id, x.text])),
  },
};

// ---------- 2. Project planning · The release slipped by a week ----------

const release: Meaning = {
  id: 'meaning.release',
  name: 'Project planning · The release slipped by a week.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'release',
    elements: [el('own', 'presence', { own: true }), el('release', 'object')],
    statements: [
      { id: 'r1', say: { p: 'shifts', what: 'release', later: true }, commitment: 'reported', basis: '“slipped by a week”' },
      { id: 'q1', say: { p: 'question', about: 'r1', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['scope', 'absence', 'dependency', 'testing', 'unnamed'], origin: 'content' }, commitment: 'possible', basis: 'the Lab’s readings' },
    ],
    time: { phases: ['planned', 'now'] },
    facets: {},
  },
  looks: { release: 'milestone' },
  first: 'scope',
  readings: {
    scope: {
      elements: [el('lead', 'presence'), el('board', 'object'), el('planned', 'object', { count: 3 }), el('added', 'object', { count: 3 })],
      looks: { board: 'board', planned: 'card', added: 'card' },
      statements: [possible('s1', { p: 'part-of', part: 'planned', whole: 'board' }), possible('s2', { p: 'joins', what: 'added', into: 'board', at: 'lead' })],
    },
    absence: {
      elements: [el('crew', 'presence', { count: 4 }), el('out', 'presence'), el('seats', 'place')],
      looks: { seats: 'seat' },
      statements: [possible('o1', { p: 'located-in', what: 'crew', place: 'seats' }), possible('o2', { p: 'part-of', part: 'out', whole: 'crew' }), possible('o3', { p: 'absent', what: 'out' })],
    },
    dependency: {
      elements: [el('crew', 'presence'), el('due', 'object'), el('delivery', 'object')],
      looks: { due: 'deadline', delivery: 'box' },
      statements: [possible('d1', { p: 'precedes', a: 'due', b: 'delivery' }), possible('d2', { p: 'waiting', what: 'crew', for: 'delivery' })],
    },
    testing: {
      elements: [el('tester', 'presence'), el('desk', 'place'), el('rig', 'object'), el('checks', 'quantity', { count: 3 }), el('plan', 'quantity')],
      looks: { desk: 'desk', rig: 'laptop', checks: 'bar' },
      statements: [possible('t1', { p: 'located-in', what: 'tester', place: 'desk' }), possible('t2', { p: 'located-in', what: 'rig', place: 'desk' }), possible('t3', { p: 'exceeds', a: 'checks', b: 'plan', aspect: 'time' })],
    },
    unnamed: { elements: [el('anyone', 'presence')], statements: [] },
  },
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

// ---------- 3. Deliveries · The parcel you ordered hasn't arrived (written as meaning only) ----------

const parcel: Meaning = {
  id: 'meaning.parcel',
  name: 'Deliveries · The parcel you ordered hasn’t arrived.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'parcel',
    elements: [el('own', 'presence', { own: true }), el('box', 'object')],
    statements: [
      { id: 'r1', say: { p: 'absent', what: 'box' }, commitment: 'reported', basis: '“hasn’t arrived”' },
      { id: 'r2', say: { p: 'waiting', what: 'own', for: 'box' }, commitment: 'implied', basis: '“you ordered”: it is expected' },
      { id: 'i1', say: { p: 'late', what: 'box' }, commitment: 'inferred', basis: 'that it is late: not stated, and never drawn' },
      { id: 'q1', say: { p: 'question', about: 'r1', asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
      { id: 'a1', say: { p: 'alternatives', question: 'q1', options: ['held_up', 'not_sent', 'next_door', 'lost', 'unnamed'], origin: 'content' }, commitment: 'possible', basis: 'the Lab’s readings' },
    ],
    time: { phases: ['ordered', 'today'] },
    facets: {},
  },
  looks: { own: 'figure', box: 'box' },
  first: 'held_up',
  readings: {
    held_up: {
      elements: [el('due', 'object')],
      looks: { due: 'deadline' },
      statements: [possible('h1', { p: 'precedes', a: 'due', b: 'box' }), possible('h2', { p: 'waiting', what: 'own', for: 'box' })],
    },
    not_sent: {
      elements: [el('seller', 'presence'), el('desk', 'place')],
      looks: { desk: 'desk' },
      statements: [possible('n1', { p: 'located-in', what: 'seller', place: 'desk' }), possible('n2', { p: 'located-in', what: 'box', place: 'desk' }), possible('n3', { p: 'waiting', what: 'box', for: 'seller' })],
    },
    next_door: {
      elements: [el('neighbour', 'presence'), el('door', 'place')],
      looks: { door: 'door' },
      statements: [possible('x1', { p: 'located-in', what: 'box', place: 'door' }), possible('x2', { p: 'located-in', what: 'neighbour', place: 'door' })],
    },
    lost: {
      elements: [el('courier', 'presence')],
      statements: [possible('l1', { p: 'passes', a: 'courier', b: 'box', mover: 'courier' }), possible('l2', { p: 'absent', what: 'box' })],
    },
    unnamed: { elements: [el('anyone', 'presence')], statements: [] },
  },
  words: {
    heading: 'What happened',
    observed: 'The parcel you ordered hasn’t arrived.',
    note: 'These are possibilities, not information.',
    held_up: 'It’s held up on the way.',
    not_sent: 'The seller hasn’t sent it yet.',
    next_door: 'It was left next door.',
    lost: 'It got lost.',
    unnamed: 'Something not yet thought of',
  },
};

export const MEANINGS: readonly Meaning[] = [noReply, release, parcel];
