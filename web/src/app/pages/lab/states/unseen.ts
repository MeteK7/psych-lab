import type { RepElement, Statement } from '../../../shared/visual';
import type { Meaning } from '../../../scenes/meaning';
import type { Situation } from './compose';

/**
 * The owner's unseen situations (2026-12-11), added after the rules were frozen: only these count in the
 * words-hidden test. Written as meaning from the owner's words alone, and each word for how a thing is given
 * one way of being, once, before any was drawn: none of it was changed after seeing a picture.
 */
const el = (id: string, kind: RepElement['kind'], extra: Partial<RepElement> = {}): RepElement => ({ id, kind, ...extra });
const reported = (id: string, say: Statement['say'], basis: string, phases?: string[]): Statement => ({ id, say, commitment: 'reported', basis, ...(phases ? { phases } : {}) });
const possible = (id: string, say: Statement['say'], basis = 'what this reading would mean'): Statement => ({ id, say, commitment: 'possible', basis });
const ask = (about: string, options: string[]): Statement[] => [
  { id: 'q1', say: { p: 'question', about, asks: 'cause' }, commitment: 'unknown', basis: 'not stated' },
  { id: 'a1', say: { p: 'alternatives', question: 'q1', options, origin: 'content' }, commitment: 'possible', basis: 'the writer’s own' },
];
const NOTE = { heading: 'What happened', note: 'These are possibilities, not information.' };
const opposite = 'the opposite, for the words-hidden test';

/** 1. Something that changed between two times. */
const GLASS: Meaning = {
  id: 'meaning.glass',
  name: 'Home · The glass of water on the desk.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'glass',
    elements: [el('glass', 'object'), el('desk', 'place')],
    statements: [
      reported('r1', { p: 'located-in', what: 'glass', place: 'desk' }, '“a glass of water on my desk”'),
      reported('r2', { p: 'form', what: 'glass', feature: 'almost-full' }, '“In the morning … almost full”', ['morning']),
      reported('r3', { p: 'form', what: 'glass', feature: 'nearly-empty' }, '“in the evening, it was nearly empty”', ['evening']),
      ...ask('r3', ['drank', 'tipped', 'crack']),
    ],
    time: { phases: ['morning', 'evening'] },
    facets: {},
  },
  looks: { glass: 'glass', desk: 'desk' },
  first: 'drank',
  readings: {
    drank: {
      elements: [el('someone', 'presence'), el('water', 'object')],
      looks: { water: 'water' },
      statements: [possible('d1', { p: 'holds', who: 'someone', what: 'glass' }), possible('d2', { p: 'flows', what: 'water', from: 'glass', to: 'someone' })],
    },
    tipped: {
      elements: [el('water', 'object')],
      looks: { water: 'water' },
      statements: [possible('t1', { p: 'form', what: 'glass', feature: 'tipped-over' }), possible('t2', { p: 'flows', what: 'water', from: 'glass', to: 'desk' })],
    },
    crack: {
      elements: [el('water', 'object')],
      looks: { water: 'water' },
      statements: [possible('c1', { p: 'form', what: 'glass', feature: 'cracked' }), possible('c2', { p: 'flows', what: 'water', from: 'glass', to: 'desk' })],
    },
  },
  words: {
    ...NOTE,
    observed: 'In the morning, a glass of water on my desk was almost full. When I returned in the evening, it was nearly empty.',
    drank: 'Someone drank the water.',
    tipped: 'The glass was accidentally tipped over, spilling most of it.',
    crack: 'A small crack in the glass caused the water to leak out.',
    'el.glass': 'glass',
    'el.desk': 'desk',
    'el.someone': 'someone',
    'el.water': 'water',
    'ft.almost-full': 'almost full',
    'ft.nearly-empty': 'nearly empty',
    'ft.tipped-over': 'tipped over',
    'ft.cracked': 'cracked',
    'at.morning': 'in the morning',
    'at.evening': 'in the evening',
  },
};

/** 2. Something that stayed the same when a change was expected. */
const TOWEL: Meaning = {
  id: 'meaning.towel',
  name: 'Home · The damp towel by the window.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'towel',
    elements: [el('towel', 'object'), el('window', 'object')],
    statements: [
      reported('r1', { p: 'located-in', what: 'towel', place: 'window' }, '“near an open window”: the contract has no word for near, so this says only that it was by it'),
      reported('r2', { p: 'form', what: 'window', feature: 'open' }, '“an open window in the morning”', ['morning']),
      reported('r3', { p: 'form', what: 'towel', feature: 'damp' }, '“a damp towel … Several hours later, it was still just as damp”', ['morning', 'later']),
      ...ask('r3', ['humid', 'closed', 'splashed']),
    ],
    time: { phases: ['morning', 'later'] },
    facets: {},
  },
  looks: { towel: 'towel', window: 'window' },
  first: 'humid',
  readings: {
    humid: {
      elements: [el('air', 'quality')],
      looks: { air: 'humid' },
      statements: [possible('h1', { p: 'form', what: 'air', feature: 'humid' }), possible('h2', { p: 'causes', cause: 'air', effect: 'r3' })],
    },
    closed: {
      elements: [el('someone', 'presence')],
      statements: [possible('w1', { p: 'contact', a: 'someone', b: 'window' }), possible('w2', { p: 'form', what: 'window', feature: 'closed' })],
    },
    splashed: {
      elements: [el('someone', 'presence'), el('water', 'object')],
      looks: { water: 'water' },
      statements: [possible('s1', { p: 'flows', what: 'water', from: 'someone', to: 'towel' }, '“splashed water onto the towel again”; that it was an accident isn’t something the contract can say')],
    },
  },
  words: {
    ...NOTE,
    observed: 'I hung a damp towel near an open window in the morning. Several hours later, it was still just as damp.',
    humid: 'The air was too humid for the towel to dry.',
    closed: 'Someone closed the window shortly after I left.',
    splashed: 'Someone accidentally splashed water onto the towel again.',
    'el.towel': 'towel',
    'el.window': 'window',
    'el.air': 'air',
    'el.someone': 'someone',
    'el.water': 'water',
    'ft.open': 'open',
    'ft.closed': 'closed',
    'ft.damp': 'damp',
    'ft.dry': 'dry',
    'ft.humid': 'humid',
    'at.morning': 'in the morning',
    'at.later': 'hours later',
  },
};

/** 3. A thing in an unusual state. */
const UMBRELLA: Meaning = {
  id: 'meaning.umbrella',
  name: 'Home · The umbrella with a bent rib.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'umbrella',
    elements: [el('umbrella', 'object'), el('rib', 'object'), el('canopy', 'object')],
    statements: [
      reported('r1', { p: 'part-of', part: 'rib', whole: 'umbrella' }, '“one of its ribs”'),
      reported('r2', { p: 'form', what: 'rib', feature: 'bent' }, '“one of its ribs was bent”'),
      reported('r3', { p: 'part-of', part: 'canopy', whole: 'umbrella' }, '“the canopy”'),
      reported('r4', { p: 'form', what: 'canopy', feature: 'sagging' }, '“leaving the canopy sagging on one side”'),
      ...ask('r2', ['wind', 'crushed', 'closing']),
    ],
    time: { phases: ['now'] },
    facets: {},
  },
  looks: { umbrella: 'umbrella', rib: 'rib', canopy: 'canopy' },
  first: 'wind',
  readings: {
    wind: {
      elements: [el('gust', 'process')],
      looks: { gust: 'wind' },
      statements: [possible('w1', { p: 'form', what: 'gust', feature: 'strong' }), possible('w2', { p: 'causes', cause: 'gust', effect: 'r2' })],
    },
    crushed: {
      elements: [el('weight', 'object')],
      looks: { weight: 'weight' },
      statements: [possible('c1', { p: 'above', a: 'weight', b: 'umbrella' }), possible('c2', { p: 'contact', a: 'weight', b: 'umbrella' }, '“crushed by something heavy while stored”: that it was stored isn’t drawn')],
    },
    closing: {
      elements: [el('someone', 'presence')],
      statements: [possible('k1', { p: 'holds', who: 'someone', what: 'umbrella' }, '“when someone closed the umbrella incorrectly”: closing, and doing it wrongly, the contract can’t say')],
    },
  },
  words: {
    ...NOTE,
    observed: 'When I opened my umbrella, one of its ribs was bent, leaving the canopy sagging on one side.',
    wind: 'Strong wind bent the rib.',
    crushed: 'The umbrella was crushed by something heavy while stored.',
    closing: 'The rib was damaged when someone closed the umbrella incorrectly.',
    'el.umbrella': 'umbrella',
    'el.rib': 'rib',
    'el.canopy': 'canopy',
    'el.gust': 'wind',
    'el.weight': 'something heavy',
    'el.someone': 'someone',
    'ft.bent': 'bent',
    'ft.sagging': 'sagging',
    'ft.strong': 'strong',
  },
};

/** 4. Anything: a gap in a row of books. */
const BOOKS: Meaning = {
  id: 'meaning.books',
  name: 'Home · The gap on the bookshelf.',
  theme: 'action',
  rep: {
    v: 1,
    id: 'books',
    elements: [el('shelf', 'place'), el('left', 'object'), el('book', 'object'), el('right', 'object')],
    statements: [
      reported('r1', { p: 'located-in', what: 'left', place: 'shelf' }, '“a row of books on my shelf”'),
      reported('r2', { p: 'located-in', what: 'book', place: 'shelf' }, '“where a book had previously been”', ['before']),
      reported('r3', { p: 'located-in', what: 'right', place: 'shelf' }, '“in the middle of a row”'),
      reported('r4', { p: 'absent', what: 'book' }, '“an empty space in the middle of a row of books”', ['now']),
      ...ask('r4', ['borrowed', 'fell', 'moved']),
    ],
    time: { phases: ['before', 'now'] },
    facets: {},
  },
  looks: { shelf: 'shelf', left: 'book', book: 'book', right: 'book' },
  first: 'borrowed',
  readings: {
    borrowed: {
      elements: [el('someone', 'presence')],
      statements: [possible('b1', { p: 'holds', who: 'someone', what: 'book' })],
    },
    fell: {
      elements: [el('back', 'place')],
      statements: [possible('f1', { p: 'located-in', what: 'book', place: 'back' }), possible('f2', { p: 'form', what: 'book', feature: 'fallen' })],
    },
    moved: {
      elements: [el('elsewhere', 'place')],
      looks: { elsewhere: 'room' },
      statements: [possible('m1', { p: 'located-in', what: 'book', place: 'elsewhere' })],
    },
  },
  words: {
    ...NOTE,
    observed: 'I noticed an empty space in the middle of a row of books on my shelf, where a book had previously been.',
    borrowed: 'Someone borrowed the book.',
    fell: 'The book fell behind the shelf.',
    moved: 'Someone moved it to another room.',
    'el.shelf': 'shelf',
    'el.left': 'books',
    'el.book': 'book',
    'el.right': 'books',
    'el.someone': 'someone',
    'el.back': 'behind the shelf',
    'el.elsewhere': 'another room',
    'ft.fallen': 'fallen',
    'at.before': 'before',
    'at.now': 'when I noticed',
  },
};

export const UNSEEN: readonly Situation[] = [
  {
    id: 'glass',
    name: GLASS.name,
    meaning: GLASS,
    how: { 'almost-full': { level: 0.85 }, 'nearly-empty': { level: 0.1 }, 'tipped-over': { turned: 90 }, cracked: { apart: 0.15 } },
    test: {
      r2: { says: 'In the morning, it was almost full.', instead: [reported('r2', { p: 'form', what: 'glass', feature: 'nearly-empty' }, opposite, ['morning'])] },
      r3: { says: 'In the evening, it was nearly empty.', instead: [reported('r3', { p: 'form', what: 'glass', feature: 'almost-full' }, opposite, ['evening'])] },
      t1: { says: 'The glass was tipped over.', instead: [] },
      c1: { says: 'The glass had a crack.', instead: [] },
    },
  },
  {
    id: 'towel',
    name: TOWEL.name,
    meaning: TOWEL,
    how: { damp: { level: 0.5 }, dry: { level: 0 }, open: { look: 'window-open' }, closed: { look: 'window-closed' } },
    test: {
      r3: { says: 'Hours later, the towel was still just as damp.', instead: [reported('r3', { p: 'form', what: 'towel', feature: 'damp' }, opposite, ['morning']), reported('r3x', { p: 'form', what: 'towel', feature: 'dry' }, opposite, ['later'])] },
      r2: { says: 'In the morning, the window was open.', instead: [reported('r2', { p: 'form', what: 'window', feature: 'closed' }, opposite, ['morning'])] },
      w2: { says: 'Someone closed the window.', instead: [possible('w2', { p: 'form', what: 'window', feature: 'open' })] },
      h1: { says: 'The air was humid.', instead: [] },
    },
  },
  {
    id: 'umbrella',
    name: UMBRELLA.name,
    meaning: UMBRELLA,
    how: { bent: { place: { at: 1, from: 0 } }, sagging: { place: { at: 1, from: 0 } } },
    test: {
      r2: { says: 'One of its ribs was bent.', instead: [] },
      r4: { says: 'The canopy sagged on one side.', instead: [] },
    },
  },
  {
    id: 'books',
    name: BOOKS.name,
    meaning: BOOKS,
    how: { fallen: { turned: 90 } },
    test: {
      r4: { says: 'When I noticed, the book was gone.', instead: [reported('r4x', { p: 'located-in', what: 'book', place: 'shelf' }, opposite, ['now'])] },
      f2: { says: 'The book had fallen over.', instead: [] },
    },
  },
];
