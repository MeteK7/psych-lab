import type { FreeTextFixture } from './free-text-fixtures';
import { el, f, fixture, s } from './free-text-fixtures';

/**
 * STUDY CODE, Track A (TRACK-A: AI-generated, development only, not validated). Milestone B's
 * generalization cases (2026-12-01): six fresh synthetic situations, written only after the rules were
 * frozen (docs/visual-free-text-evaluation.md records the frozen files' checksums), in domains the
 * implementation fixtures don't use. They are kept apart from the implementation fixtures, and nothing
 * was changed to make them pass: they show how the frozen pipeline meets inputs it wasn't shaped on,
 * failures included. Not in the development set: a live run on them needs your approval of the texts
 * first. No protected, Track B or held-out material.
 */
export const EVAL_FIXTURES: readonly FreeTextFixture[] = [
  fixture(
    'E001',
    'The plumber said he would come on Tuesday morning. It is now Tuesday evening, and the leak under the sink has got worse.',
    [
      s('S1', 'restatement', 'The plumber said he would come on Tuesday morning', ['The plumber said he would come on Tuesday morning']),
      s('S2', 'restatement', 'It is now Tuesday evening', ['It is now Tuesday evening']),
      s('S3', 'restatement', 'The leak under the sink has got worse', ['the leak under the sink has got worse']),
      s('S4', 'pragmatic inference', "The plumber hasn't come", [], { basis: 'evening, and the leak is worse' }),
      s('S5', 'open question', 'Whether the plumber will still come', ['would come'], { basis: 'not stated' }),
    ],
    {
      elements: [el('plumber', 'presence', 'figure', ['plumber']), el('leak', 'object', 'leak', ['leak']), el('sink', 'place', 'sink', ['sink'])],
      forms: [
        { statement: 'S1', say: [], none: 'a promise to come is not a form the contract has' },
        { statement: 'S2', say: [], none: 'a time of day alone is not a form' },
        { statement: 'S3', say: [f('form', { what: 'leak', feature: 'worse' }), f('located-in', { what: 'leak', place: 'sink' })] },
        { statement: 'S4', say: [f('absent', { what: 'plumber' })] },
        { statement: 'S5', say: [f('question', { about: 'plumber', asks: 'whether' })] },
      ],
      options: [],
      suggested: [
        { id: 'earlier_job', caption: 'An earlier job ran over.', basis: 'tradespeople’s days often run late', elements: [el('job', 'object', 'card', ['earlier job'])], say: [f('holds', { who: 'plumber', what: 'job' })] },
        { id: 'forgot', caption: 'The plumber forgot to write it down.', basis: 'a spoken arrangement can be lost', elements: [], say: [f('apart', { a: 'plumber', b: 'sink' })] },
      ],
    },
  ),
  fixture(
    'E002',
    "Jonas's teacher sent a short email home asking his parents to call the school.",
    [
      s('S1', 'restatement', "Jonas's teacher sent a short email to his parents", ["Jonas's teacher sent a short email home"]),
      s('S2', 'restatement', "The email asks Jonas's parents to call the school", ['asking his parents to call the school']),
      s('S3', 'open question', 'What the teacher wants to talk about', ['call the school'], { basis: 'not stated' }),
    ],
    {
      elements: [el('teacher', 'presence', 'figure', ['teacher']), el('email', 'object', 'bubble', ['email']), el('parents', 'presence', 'figure', ['parents'], { count: '2' }), el('school', 'place', 'school', ['school'])],
      forms: [
        { statement: 'S1', say: [f('sends', { from: 'teacher', item: 'email', to: 'parents' })] },
        { statement: 'S2', say: [], none: 'a request to call is not a form the contract has' },
        { statement: 'S3', say: [f('question', { about: 'email', asks: 'intent' })] },
      ],
      options: [],
      suggested: [
        { id: 'trip', caption: 'It is about a form for a school trip.', basis: 'schools often ask parents to call about paperwork', elements: [el('form', 'object', 'card', ['form'])], say: [f('waiting', { what: 'form', for: 'parents' })] },
        { id: 'praise', caption: 'The teacher wants to share good news about Jonas.', basis: 'not every call home is about a problem', elements: [], say: [f('sends', { from: 'teacher', item: 'email', to: 'parents' })] },
      ],
    },
  ),
  fixture(
    'E003',
    "Someone left a box of tomato seedlings by the garden gate with a note saying 'free to a good home'.",
    [
      s('S1', 'restatement', 'Someone left a box of tomato seedlings by the garden gate', ['Someone left a box of tomato seedlings by the garden gate']),
      s('S2', 'restatement', "A note with the box says 'free to a good home'", ["a note saying 'free to a good home'"]),
      s('S3', 'open question', 'Who left the seedlings', ['Someone left'], { basis: 'not stated' }),
    ],
    {
      elements: [el('box', 'object', 'box', ['box of tomato seedlings']), el('gate', 'place', 'garden gate', ['garden gate']), el('note', 'object', 'note', ['note'])],
      forms: [
        { statement: 'S1', say: [f('located-in', { what: 'box', place: 'gate' })] },
        { statement: 'S2', say: [f('part-of', { part: 'note', whole: 'box' })] },
        { statement: 'S3', say: [f('question', { about: 'box', asks: 'cause' })] },
      ],
      options: [],
      suggested: [{ id: 'grew_too_many', caption: 'A neighbour grew more seedlings than they needed.', basis: 'gardeners often have spares', elements: [el('neighbour', 'presence', 'figure', ['A neighbour'])], say: [f('sends', { from: 'neighbour', item: 'box', to: 'neighbour' })] }],
    },
  ),
  fixture(
    'E004',
    'Half of the volleyball team arrived late to practice, and the coach started without them.',
    [
      s('S1', 'restatement', 'Half of the volleyball team arrived late to practice', ['Half of the volleyball team arrived late to practice']),
      s('S2', 'restatement', 'The coach started practice without the late half of the team', ['the coach started without them']),
      s('S3', 'open question', 'Why half the team was late', ['arrived late'], { basis: 'not stated' }),
    ],
    {
      elements: [el('team', 'presence', 'figure', ['volleyball team'], { count: '6' }), el('late', 'presence', 'figure', ['Half of the volleyball team'], { count: '3' }), el('coach', 'presence', 'figure', ['coach'])],
      forms: [
        { statement: 'S1', say: [f('part-of', { part: 'late', whole: 'team' }), f('absent', { what: 'late' })] },
        { statement: 'S2', say: [], none: 'starting without someone is not a form the contract has' },
        { statement: 'S3', say: [f('question', { about: 'late', asks: 'cause' })] },
      ],
      options: [],
      suggested: [{ id: 'bus', caption: 'Their bus was delayed.', basis: 'groups arriving late together often share a journey', elements: [el('bus', 'object', 'bus', ['bus'])], say: [f('holds', { who: 'late', what: 'bus' })] }],
    },
  ),
  fixture(
    'E005',
    'The order page says the jacket was delivered, but there is nothing on the doorstep.',
    [
      s('S1', 'restatement', 'The order page says the jacket was delivered', ['The order page says the jacket was delivered']),
      s('S2', 'restatement', 'There is nothing on the doorstep', ['there is nothing on the doorstep']),
      s('S3', 'conventional meaning', 'The writer sets what the order page says against the empty doorstep', ['but'], { licence: 'but' }),
      s('S4', 'pragmatic inference', 'The jacket was delivered', [], { basis: 'only the order page says so' }),
    ],
    {
      elements: [el('page', 'object', 'order page', ['order page']), el('jacket', 'object', 'box', ['jacket']), el('doorstep', 'place', 'doorstep', ['doorstep'])],
      forms: [
        { statement: 'S1', say: [f('form', { what: 'page', feature: 'delivered' })] },
        { statement: 'S2', say: [], none: 'nothing on the doorstep: the jacket isn’t named in these words' },
        { statement: 'S3', say: [f('contrasts', { a: 'S1', b: 'S2' })] },
        { statement: 'S4', say: [f('located-in', { what: 'jacket', place: 'doorstep' })] },
      ],
      options: [],
      suggested: [
        { id: 'wrong_door', caption: 'It was left at the wrong door.', basis: 'deliveries go astray', elements: [el('other_door', 'place', 'door', ['wrong door'])], say: [f('located-in', { what: 'jacket', place: 'other_door' })] },
        { id: 'taken', caption: 'Someone took it from the doorstep.', basis: 'parcels are sometimes taken', elements: [], say: [f('absent', { what: 'jacket' })] },
      ],
    },
  ),
  fixture(
    'E006',
    "During the video call, Ana's camera froze and her colleagues kept talking for five minutes.",
    [
      s('S1', 'restatement', "During the video call, Ana's camera froze", ["During the video call, Ana's camera froze"]),
      s('S2', 'restatement', "Ana's colleagues kept talking for five minutes", ['her colleagues kept talking for five minutes']),
      s('S3', 'pragmatic inference', "Ana's colleagues didn't notice her camera had frozen", [], { basis: 'they kept talking' }),
      s('S4', 'open question', 'Whether Ana could still hear them', ['camera froze'], { basis: 'not stated' }),
    ],
    {
      elements: [el('ana', 'presence', 'figure', ['Ana']), el('camera', 'object', 'camera', ['camera']), el('colleagues', 'presence', 'figure', ['colleagues'], { count: 'several' }), el('call', 'process', 'video call', ['video call'])],
      forms: [
        { statement: 'S1', say: [f('form', { what: 'camera', feature: 'froze' })] },
        { statement: 'S2', say: [], none: 'talking on is not a form the contract has' },
        { statement: 'S3', say: [], none: 'not noticing is the interpreter’s' },
        { statement: 'S4', say: [f('question', { about: 'ana', asks: 'attention' })] },
      ],
      options: [],
      suggested: [
        { id: 'not_seen', caption: 'Her colleagues didn’t see that her picture had stopped.', basis: 'a frozen picture looks like someone listening', elements: [], say: [f('apart', { a: 'colleagues', b: 'ana' })] },
        { id: 'waited', caption: 'They were waiting for her to come back.', basis: 'some people keep the call going', elements: [], say: [f('waiting', { what: 'colleagues', for: 'ana' })] },
      ],
    },
  ),
];
