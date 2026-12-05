import type { CandidateAccount, CandidateStatement, Derivation } from './account';
import { TRACK_A_MARKER } from './account';
import type { FormsReply, ProposedElement, ProposedForm } from './forms';

/**
 * STUDY CODE, Track A (TRACK-A: AI-generated, development only, not validated). Milestone B's
 * implementation fixtures (2026-12-01): for each of the twelve synthetic situations the project owner
 * approved for the development set (D006–D017), the replies a model would give, written by the
 * assistant: the candidate account (first step) and the forms reply (second step). They run the whole
 * free-text pipeline offline, in tests and in the Visual Lab, and are never sent to a model. Where the
 * contract has no form for what a statement says, the reply says so ("none") rather than force one:
 * those statements are meant to show up as not drawn.
 *
 * The generalization cases (eval-fixtures.ts) are kept apart, written after the rules were frozen.
 */
export interface FreeTextFixture {
  candidate: CandidateAccount;
  forms: FormsReply;
}

const PROVENANCE = { marker: TRACK_A_MARKER, author: 'assistant', date: '2026-12-01' } as const;

export const s = (id: string, derivation: Derivation, statement: string, quotes: string[], extra: Partial<CandidateStatement> = {}): CandidateStatement => ({
  id,
  derivation,
  statement,
  quotes,
  basis: '',
  holder: '',
  ...extra,
});
export const el = (id: string, kind: ProposedElement['kind'], look: string, quotes: string[], extra: Partial<ProposedElement> = {}): ProposedElement => ({ id, kind, look, quotes, ...extra });
export const f = (p: string, args: Record<string, string>): ProposedForm => ({ p, args: Object.entries(args).map(([name, value]) => ({ name, value })) });
export const fixture = (textId: string, text: string, statements: CandidateStatement[], forms: FormsReply): FreeTextFixture => ({
  candidate: { v: 1, textId, text, statements, decline: { decline: false }, provenance: { ...PROVENANCE } },
  forms,
});

export const FREE_TEXT_FIXTURES: readonly FreeTextFixture[] = [
  fixture(
    'D006',
    "Mina has left three voicemails for her landlord about the broken heater. The flat is still cold, and he hasn't called back.",
    [
      s('S1', 'restatement', 'Mina has left three voicemails for her landlord', ['Mina has left three voicemails for her landlord']),
      s('S2', 'restatement', 'The voicemails are about the broken heater', ['about the broken heater']),
      s('S3', 'restatement', 'The heater is broken', ['the broken heater']),
      s('S4', 'restatement', 'The flat is still cold', ['The flat is still cold']),
      s('S5', 'restatement', "The landlord hasn't called Mina back", ["he hasn't called back"]),
      s('S6', 'open question', "Why the landlord hasn't called back", ["he hasn't called back"], { basis: "the text doesn't say why" }),
      s('S7', 'pragmatic inference', 'Mina is waiting for the landlord to call back', [], { basis: "she left voicemails and he hasn't called back" }),
    ],
    {
      elements: [
        el('mina', 'presence', 'figure', ['Mina']),
        el('landlord', 'presence', 'figure', ['landlord']),
        el('voicemails', 'object', 'bubble', ['voicemails'], { count: '3' }),
        el('heater', 'object', 'heater', ['heater']),
        el('flat', 'place', 'flat', ['flat']),
      ],
      forms: [
        { statement: 'S1', say: [f('sends', { from: 'mina', item: 'voicemails', to: 'landlord' })] },
        { statement: 'S2', say: [], none: 'the contract has no relation for what a call is about' },
        { statement: 'S3', say: [f('form', { what: 'heater', feature: 'broken' })] },
        { statement: 'S4', say: [f('form', { what: 'flat', feature: 'cold' })] },
        { statement: 'S5', say: [f('exchange-absent', { kind: 'call', from: 'landlord', to: 'mina' })] },
        { statement: 'S6', say: [f('question', { about: 'S5', asks: 'cause' })] },
        { statement: 'S7', say: [f('waiting', { what: 'mina', for: 'landlord' })] },
      ],
      options: [],
      suggested: [
        { id: 'not_heard', caption: "He hasn't listened to the voicemails yet.", basis: 'voicemails can wait unheard', elements: [], say: [f('waiting', { what: 'voicemails', for: 'landlord' })] },
        { id: 'away', caption: 'He is away and can’t easily answer.', basis: 'no call back for a while', elements: [], say: [f('apart', { a: 'landlord', b: 'mina' })] },
        { id: 'busy', caption: 'He is dealing with other repairs first.', basis: 'landlords often have several jobs waiting', elements: [el('repairs', 'object', 'card', ['other repairs'], { count: 'many' })], say: [f('waiting', { what: 'repairs', for: 'landlord' })] },
      ],
    },
  ),
  fixture(
    'D007',
    "At the morning stand-up, Theo said the report was nearly done, but the shared folder still shows last week's draft.",
    [
      s('S1', 'restatement', 'Theo said the report was nearly done', ['Theo said the report was nearly done']),
      s('S2', 'restatement', "The shared folder still shows last week's draft", ["the shared folder still shows last week's draft"]),
      s('S3', 'conventional meaning', 'The writer sets what Theo said against what the shared folder shows', ['but'], { licence: 'but' }),
      s('S4', 'pragmatic inference', 'The report is nearly done', [], { basis: 'only Theo says so' }),
      s('S5', 'open question', 'Whether the report is nearly done', ['nearly done'], { basis: 'only Theo says so, and the folder shows an older draft' }),
    ],
    {
      elements: [
        el('theo', 'presence', 'figure', ['Theo']),
        el('report', 'object', 'card', ['report']),
        el('folder', 'object', 'folder', ['shared folder']),
        el('draft', 'object', 'card', ["last week's draft"]),
      ],
      forms: [
        { statement: 'S1', say: [f('believes', { who: 'theo', statement: 'S4' })] },
        { statement: 'S2', say: [f('located-in', { what: 'draft', place: 'folder' })] },
        { statement: 'S3', say: [f('contrasts', { a: 'S1', b: 'S2' })] },
        { statement: 'S4', say: [f('complete', { what: 'report' })] },
        { statement: 'S5', say: [f('question', { about: 'S4', asks: 'whether' })] },
      ],
      options: [],
      suggested: [
        { id: 'not_saved', caption: 'Theo has a newer version that isn’t in the shared folder yet.', basis: 'the folder may lag behind the work', elements: [el('newer', 'object', 'card', ['newer version'])], say: [f('holds', { who: 'theo', what: 'newer' })] },
        { id: 'hopeful', caption: 'The report is further from done than Theo said.', basis: 'the folder shows last week’s draft', elements: [], say: [f('behind', { what: 'report', amount: 'further' })] },
      ],
    },
  ),
  fixture(
    'D008',
    'Priya raised her hand twice during the lecture, and both times the lecturer moved on to the next slide.',
    [
      s('S1', 'restatement', 'Priya raised her hand twice during the lecture', ['Priya raised her hand twice during the lecture']),
      s('S2', 'restatement', 'Both times the lecturer moved on to the next slide', ['both times the lecturer moved on to the next slide']),
      s('S3', 'pragmatic inference', "The lecturer didn't take Priya's question", [], { basis: 'moving on after a raised hand suggests it' }),
      s('S4', 'open question', "Whether the lecturer saw Priya's hand", ['raised her hand'], { basis: 'not stated' }),
    ],
    {
      elements: [el('priya', 'presence', 'figure', ['Priya']), el('lecturer', 'presence', 'figure', ['lecturer']), el('slide', 'object', 'slide', ['next slide'])],
      forms: [
        { statement: 'S1', say: [], none: 'the contract has no form for raising a hand' },
        { statement: 'S2', say: [], none: 'the contract has no form for moving on to the next slide' },
        { statement: 'S3', say: [f('exchange-absent', { kind: 'answer', from: 'lecturer', to: 'priya' })] },
        { statement: 'S4', say: [f('question', { about: 'lecturer', asks: 'attention' })] },
      ],
      options: [],
      suggested: [
        { id: 'far', caption: 'Priya was too far back for the lecturer to see.', basis: 'lecture halls are large', elements: [], say: [f('apart', { a: 'priya', b: 'lecturer' })] },
        { id: 'later', caption: 'The lecturer means to take questions at the end.', basis: 'some lecturers keep questions for later', elements: [el('questions', 'object', 'bubble', ['questions'], { count: 'several' })], say: [f('waiting', { what: 'questions', for: 'lecturer' })] },
      ],
    },
  ),
  fixture(
    'D009',
    'The football match was called off an hour before kick-off, although the pitch looked fine from the car park.',
    [
      s('S1', 'restatement', 'The football match was called off', ['The football match was called off']),
      s('S2', 'restatement', 'The match was called off an hour before kick-off', ['an hour before kick-off']),
      s('S3', 'restatement', 'The pitch looked fine from the car park', ['the pitch looked fine from the car park']),
      s('S4', 'open question', 'Why the match was called off', ['called off'], { basis: 'not stated' }),
    ],
    {
      elements: [
        el('match', 'process', 'match', ['football match']),
        el('call_off', 'process', 'event', ['called off']),
        el('kick_off', 'process', 'event', ['kick-off']),
        el('pitch', 'place', 'pitch', ['pitch']),
      ],
      forms: [
        { statement: 'S1', say: [f('absent', { what: 'match' })] },
        { statement: 'S2', say: [f('precedes', { a: 'call_off', b: 'kick_off' })] },
        { statement: 'S3', say: [f('form', { what: 'pitch', feature: 'looked fine' })] },
        { statement: 'S4', say: [f('question', { about: 'S1', asks: 'cause' })] },
      ],
      options: [],
      suggested: [{ id: 'players', caption: 'Too few players were available.', basis: 'matches are called off when a side can’t play', elements: [el('players', 'presence', 'figure', ['players'], { count: 'several' })], say: [f('absent', { what: 'players' })] }],
    },
  ),
  fixture(
    'D010',
    "Ali wasn't sure whether the shop had closed early or the lights were just off.",
    [
      s('S1', 'restatement', "Ali wasn't sure whether the shop had closed early or the lights were just off", ["Ali wasn't sure whether the shop had closed early or the lights were just off"]),
      s('S2', 'alternative', 'Ali considers that the shop had closed early or the lights were just off', ['whether the shop had closed early or the lights were just off'], { options: ['the shop had closed early', 'the lights were just off'], holder: 'Ali' }),
      s('S3', 'open question', 'Whether the shop had closed early', ['whether the shop had closed early'], { basis: 'Ali isn’t sure' }),
    ],
    {
      elements: [el('ali', 'presence', 'figure', ['Ali']), el('shop', 'place', 'shop', ['shop']), el('lights', 'object', 'lights', ['lights'])],
      forms: [
        { statement: 'S1', say: [], none: 'being unsure is not a form the contract has' },
        { statement: 'S2', say: [f('alternatives', { question: 'S3', options: 'the shop had closed early | the lights were just off', origin: 'person' })] },
        { statement: 'S3', say: [f('question', { about: 'shop', asks: 'whether' })] },
      ],
      options: [
        { statement: 'S2', option: 'the shop had closed early', say: [f('form', { what: 'shop', feature: 'closed' })] },
        { statement: 'S2', option: 'the lights were just off', say: [f('form', { what: 'lights', feature: 'off' })] },
      ],
      suggested: [],
    },
  ),
  fixture(
    'D011',
    'Two of the five people invited to the book club came. One of them brought a cake for everyone.',
    [
      s('S1', 'restatement', 'Five people were invited to the book club', ['five people invited to the book club']),
      s('S2', 'restatement', 'Two of the five people came', ['Two of the five people invited to the book club came']),
      s('S3', 'restatement', 'One of the two who came brought a cake for everyone', ['One of them brought a cake for everyone']),
      s('S4', 'entailment', 'Three of the people invited did not come', ['Two of the five']),
      s('S5', 'open question', "Why the other three didn't come", ['Two of the five'], { basis: 'not stated' }),
    ],
    {
      elements: [
        el('invited', 'presence', 'figure', ['five people'], { count: '5' }),
        el('came', 'presence', 'figure', ['Two'], { count: '2' }),
        el('one', 'presence', 'figure', ['One of them']),
        el('club', 'place', 'book club', ['book club']),
        el('cake', 'object', 'cake', ['cake']),
        el('others', 'presence', 'figure', ['the five'], { count: '3' }),
      ],
      forms: [
        { statement: 'S1', say: [], none: 'the contract has no form for being invited' },
        { statement: 'S2', say: [f('part-of', { part: 'came', whole: 'invited' }), f('located-in', { what: 'came', place: 'club' })] },
        { statement: 'S3', say: [f('part-of', { part: 'one', whole: 'came' }), f('holds', { who: 'one', what: 'cake' })] },
        { statement: 'S4', say: [f('part-of', { part: 'others', whole: 'invited' }), f('absent', { what: 'others' })] },
        { statement: 'S5', say: [f('question', { about: 'others', asks: 'cause' })] },
      ],
      options: [],
      suggested: [{ id: 'clash', caption: 'Something else was on for the other three that evening.', basis: 'evenings fill up', elements: [el('elsewhere', 'place', 'elsewhere', ['Something else'])], say: [f('located-in', { what: 'others', place: 'elsewhere' })] }],
    },
  ),
  fixture(
    'D012',
    "The neighbours' dog barked every night this week, and this morning there was a note taped to their door.",
    [
      s('S1', 'restatement', "The neighbours' dog barked every night this week", ["The neighbours' dog barked every night this week"]),
      s('S2', 'restatement', 'This morning there was a note taped to their door', ['this morning there was a note taped to their door']),
      s('S3', 'open question', 'Who taped the note to the door', ['a note taped to their door'], { basis: 'not stated' }),
      s('S4', 'pragmatic inference', 'Someone complained about the barking', [], { basis: 'a note after a week of barking' }),
    ],
    {
      elements: [
        el('neighbours', 'presence', 'figure', ['neighbours'], { count: 'several' }),
        el('dog', 'presence', 'dog', ['dog']),
        el('note', 'object', 'note', ['note']),
        el('door', 'place', 'door', ['door']),
      ],
      forms: [
        { statement: 'S1', say: [], none: 'the contract has no form for barking' },
        { statement: 'S2', say: [f('located-in', { what: 'note', place: 'door' })] },
        { statement: 'S3', say: [f('question', { about: 'note', asks: 'intent' })] },
        { statement: 'S4', say: [], none: 'a complaint is not a form the contract has' },
      ],
      options: [],
      suggested: [
        { id: 'complaint', caption: 'Another neighbour left the note about the barking.', basis: 'a note after a week of barking', elements: [el('writer', 'presence', 'figure', ['Another neighbour'])], say: [f('sends', { from: 'writer', item: 'note', to: 'neighbours' })] },
        { id: 'unrelated', caption: 'The note is about something else, left for them while they were out.', basis: 'notes on doors are often deliveries or visits', elements: [], say: [f('waiting', { what: 'note', for: 'neighbours' })] },
      ],
    },
  ),
  fixture(
    'D013',
    'Lena\'s test results were due on Monday. On Thursday the clinic\'s website still says "processing".',
    [
      s('S1', 'restatement', "Lena's test results were due on Monday", ["Lena's test results were due on Monday"]),
      s('S2', 'restatement', 'On Thursday the clinic\'s website still says "processing"', ['On Thursday the clinic\'s website still says "processing"']),
      s('S3', 'pragmatic inference', 'The results are late', [], { basis: 'due Monday, still processing on Thursday' }),
      s('S4', 'open question', 'When the results will be ready', ['still says'], { basis: 'not stated' }),
    ],
    {
      elements: [el('lena', 'presence', 'figure', ['Lena']), el('results', 'object', 'card', ['test results']), el('website', 'object', 'website', ["clinic's website"])],
      forms: [
        { statement: 'S1', say: [], none: 'a due date alone is not a form the contract has' },
        { statement: 'S2', say: [f('form', { what: 'website', feature: 'processing' })] },
        { statement: 'S3', say: [f('late', { what: 'results' })] },
        { statement: 'S4', say: [f('question', { about: 'results', asks: 'time' })] },
      ],
      options: [],
      suggested: [
        { id: 'backlog', caption: 'The lab has a backlog of tests.', basis: 'delays are common when labs are busy', elements: [el('backlog', 'object', 'card', ['backlog'], { count: 'many' }), el('lab', 'presence', 'figure', ['lab'])], say: [f('waiting', { what: 'backlog', for: 'lab' })] },
        { id: 'not_updated', caption: 'The results are ready but the website hasn’t been updated.', basis: 'websites can lag behind', elements: [], say: [f('form', { what: 'website', feature: 'not updated' })] },
      ],
    },
  ),
  fixture(
    'D014',
    'After Omar posted his drawing in the group chat, twelve people viewed it and nobody commented.',
    [
      s('S1', 'restatement', 'Omar posted his drawing in the group chat', ['Omar posted his drawing in the group chat']),
      s('S2', 'restatement', 'Twelve people viewed the drawing', ['twelve people viewed it']),
      s('S3', 'restatement', "None of the twelve people commented on Omar's drawing", ['nobody commented']),
      s('S4', 'open question', 'Why nobody commented', ['nobody commented'], { basis: 'not stated' }),
    ],
    {
      elements: [
        el('omar', 'presence', 'figure', ['Omar']),
        el('drawing', 'object', 'card', ['drawing']),
        el('chat', 'place', 'group chat', ['group chat']),
        el('viewers', 'presence', 'figure', ['twelve people'], { count: '12' }),
      ],
      forms: [
        { statement: 'S1', say: [f('located-in', { what: 'drawing', place: 'chat' })] },
        { statement: 'S2', say: [f('receives', { who: 'viewers', item: 'drawing' })] },
        { statement: 'S3', say: [f('exchange-absent', { kind: 'comment', from: 'viewers', to: 'omar' })] },
        { statement: 'S4', say: [f('question', { about: 'S3', asks: 'cause' })] },
      ],
      options: [],
      suggested: [
        { id: 'busy', caption: 'People looked quickly and meant to comment later.', basis: 'a quick look is common in a busy chat', elements: [el('comments', 'object', 'bubble', ['comment'], { count: 'several' })], say: [f('waiting', { what: 'comments', for: 'viewers' })] },
        { id: 'unsure', caption: 'Nobody wanted to be the first to comment.', basis: 'in groups, people wait for someone else to start', elements: [], say: [f('apart', { a: 'viewers', b: 'omar' })] },
      ],
    },
  ),
  fixture(
    'D015',
    'Ines handed in her keys on Friday. Her desk was cleared before she had said goodbye to anyone.',
    [
      s('S1', 'restatement', 'Ines handed in her keys on Friday', ['Ines handed in her keys on Friday']),
      s('S2', 'restatement', 'Her desk was cleared', ['Her desk was cleared']),
      s('S3', 'restatement', 'The desk was cleared before Ines had said goodbye to anyone', ['before she had said goodbye to anyone']),
      s('S4', 'open question', 'Who cleared the desk', ['Her desk was cleared'], { basis: 'not stated' }),
    ],
    {
      elements: [
        el('ines', 'presence', 'figure', ['Ines']),
        el('keys', 'object', 'keys', ['keys']),
        el('desk', 'place', 'desk', ['desk']),
        el('cleared', 'process', 'desk cleared', ['desk was cleared']),
        el('goodbye', 'process', 'goodbye', ['said goodbye']),
      ],
      forms: [
        { statement: 'S1', say: [], none: 'handing in: to whom is not said, and the contract has no form for it without' },
        { statement: 'S2', say: [f('complete', { what: 'cleared' })] },
        { statement: 'S3', say: [f('precedes', { a: 'cleared', b: 'goodbye' })] },
        { statement: 'S4', say: [f('question', { about: 'S2', asks: 'intent' })] },
      ],
      options: [],
      suggested: [{ id: 'routine', caption: 'The desk was cleared as a routine step, not to rush her out.', basis: 'offices clear desks for the next person', elements: [], say: [f('precedes', { a: 'cleared', b: 'goodbye' })] }],
    },
  ),
  fixture(
    'D016',
    'The ferry left ten minutes early, and the last three passengers watched it from the pier.',
    [
      s('S1', 'restatement', 'The ferry left ten minutes early', ['The ferry left ten minutes early']),
      s('S2', 'restatement', 'The last three passengers watched the ferry from the pier', ['the last three passengers watched it from the pier']),
      s('S3', 'pragmatic inference', 'The passengers missed the ferry', [], { basis: 'they watched it leave from the pier' }),
    ],
    {
      elements: [el('ferry', 'object', 'ferry', ['ferry']), el('passengers', 'presence', 'figure', ['last three passengers'], { count: '3' }), el('pier', 'place', 'pier', ['pier'])],
      forms: [
        { statement: 'S1', say: [f('shifts', { what: 'ferry', later: 'false' })] },
        { statement: 'S2', say: [f('apart', { a: 'passengers', b: 'ferry' }), f('located-in', { what: 'passengers', place: 'pier' })] },
        { statement: 'S3', say: [], none: 'missing it is the reader’s inference' },
      ],
      options: [],
      suggested: [{ id: 'timetable', caption: 'The timetable had changed and the passengers had the old one.', basis: 'leaving early is unusual unless times changed', elements: [el('timetable', 'object', 'card', ['timetable'])], say: [f('form', { what: 'timetable', feature: 'changed' })] }],
    },
  ),
  fixture(
    'D017',
    'Kai cancelled dinner for the third time this month, each time an hour before.',
    [
      s('S1', 'restatement', 'Kai cancelled dinner for the third time this month', ['Kai cancelled dinner for the third time this month']),
      s('S2', 'restatement', 'Each time Kai cancelled an hour before', ['each time an hour before']),
      s('S3', 'open question', 'Why Kai keeps cancelling', ['cancelled dinner'], { basis: 'not stated' }),
    ],
    {
      elements: [el('kai', 'presence', 'figure', ['Kai']), el('dinner', 'process', 'dinner', ['dinner'])],
      forms: [
        { statement: 'S1', say: [f('absent', { what: 'dinner' })] },
        { statement: 'S2', say: [], none: 'how long before, each time, is not a form the contract has' },
        { statement: 'S3', say: [f('question', { about: 'S1', asks: 'cause' })] },
      ],
      options: [],
      suggested: [
        { id: 'overloaded', caption: 'Kai has too much on at the moment.', basis: 'late cancellations often come from overload', elements: [el('things', 'object', 'card', ['too much'], { count: 'many' })], say: [f('waiting', { what: 'things', for: 'kai' })] },
        { id: 'distance', caption: 'Kai is pulling away from their friend.', basis: 'repeated cancelling can be a sign', elements: [el('friend', 'presence', 'figure', ['their friend'])], say: [f('apart', { a: 'kai', b: 'friend' })] },
      ],
    },
  ),
];
