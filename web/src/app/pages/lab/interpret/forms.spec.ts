import { TRACK_A_MARKER } from './account';
import { FORMS_SCHEMA, toForm } from './forms';
import { FREE_TEXT_FIXTURES, el, f, fixture, s } from './free-text-fixtures';
import { interpret } from './pipeline';
import { CANDIDATE_SCHEMA } from './account';
import { schemaProblems } from './schema-check';

/**
 * Milestone B, the forms step (TRACK-A: AI-generated, development only, not validated): grounding only
 * removes. Elements must be named in the text; a form can't bring in what its statement doesn't say;
 * categories are the validator's; the existing mapper decides the rest; the AI's suggestions never
 * enter the representation.
 */
describe('Track A, Milestone B: the forms step, grounded', () => {
  const text = 'Sam left two notes for the caretaker, and the caretaker hasn’t answered.';
  const base = (forms: Parameters<typeof fixture>[3], statements = [s('S1', 'restatement', 'Sam left two notes for the caretaker', ['Sam left two notes for the caretaker']), s('S2', 'restatement', "The caretaker hasn't answered Sam", ['the caretaker hasn’t answered'])]) =>
    interpret(fixture('T1', text, statements, forms).candidate, forms).grounded;
  const els = [el('sam', 'presence', 'figure', ['Sam']), el('caretaker', 'presence', 'figure', ['caretaker']), el('notes', 'object', 'bubble', ['notes'], { count: '2' })];

  it('holds every fixture reply to its schema, as a model reply would be', () => {
    expect(TRACK_A_MARKER).toContain('TRACK-A');
    for (const fx of FREE_TEXT_FIXTURES) {
      expect(schemaProblems({ statements: fx.candidate.statements, decline: fx.candidate.decline }, CANDIDATE_SCHEMA), fx.candidate.textId).toEqual([]);
      expect(schemaProblems(fx.forms, FORMS_SCHEMA), fx.candidate.textId).toEqual([]);
    }
  });

  it('drops nothing from the twelve fixtures but what they themselves say no form fits (a regression guard on grounding)', () => {
    for (const fx of FREE_TEXT_FIXTURES) {
      const g = interpret(fx.candidate, fx.forms).grounded;
      expect(g.refused, fx.candidate.textId).toEqual([]);
      expect(g.dropped.filter((x) => !x.why.startsWith('no form fits')), fx.candidate.textId).toEqual([]);
    }
  });

  it('refuses an element the text doesn’t name, and every form that uses it: no invented people or things', () => {
    const g = base({
      elements: [...els, el('manager', 'presence', 'figure', ['the manager'])],
      forms: [{ statement: 'S1', say: [f('sends', { from: 'sam', item: 'notes', to: 'manager' })] }],
      options: [],
      suggested: [],
    });
    expect(g.refused.map((r) => r.id)).toEqual(['manager']);
    expect(g.dropped[0].why).toMatch(/names 'manager', which isn't a grounded element/);
    expect(g.mapping.representation.statements.some((x) => JSON.stringify(x.say).includes('manager'))).toBe(false);
  });

  it('drops a form that names what its statement doesn’t mention', () => {
    const g = base({ elements: els, forms: [{ statement: 'S2', say: [f('exchange-absent', { kind: 'answer', from: 'caretaker', to: 'notes' })] }], options: [], suggested: [] });
    // "notes" isn't in S2's words ("The caretaker hasn't answered Sam").
    expect(g.dropped.map((x) => x.why).join(' ')).toMatch(/names notes, which this statement's words don't mention/);
  });

  it('keeps the validator’s category, never the reply’s: an unlicensed implication stays inferred, and is never drawn', () => {
    const g = base({ elements: els, forms: [{ statement: 'S3', say: [f('waiting', { what: 'sam', for: 'caretaker' })] }], options: [], suggested: [] }, [
      s('S1', 'restatement', 'Sam left two notes for the caretaker', ['Sam left two notes for the caretaker']),
      s('S3', 'entailment', 'Sam is waiting for the caretaker', ['left two notes']),
    ]);
    expect(g.mapping.representation.statements.find((x) => x.say.p === 'waiting')?.commitment).toBe('inferred');
  });

  it('converts arguments by the contract’s kinds, and says what is wrong', () => {
    const known = new Set(['a', 'b']);
    expect(toForm(f('apart', { a: 'a', b: 'b' }), known, new Set()).problems).toEqual([]);
    expect(toForm(f('shifts', { what: 'a', later: 'yes' }), known, new Set()).problems).toEqual(["shifts.later isn't true or false"]);
    expect(toForm(f('apart', { a: 'a' }), known, new Set()).problems).toEqual(['apart.b is missing']);
    expect(toForm(f('apart', { a: 'a', b: 'b', c: 'x' }), known, new Set()).problems).toEqual(["apart has no argument 'c'"]);
    expect(toForm(f('flies', { a: 'a' }), known, new Set()).problems).toEqual(["'flies' isn't a predicate of the contract"]);
    expect(toForm(f('cycles', { what: 'a', through: 'a, b' }), known, new Set()).form).toEqual({ p: 'cycles', what: 'a', through: ['a', 'b'] });
  });

  it('makes the text’s own options readings (the writer’s), and leaves a third person’s to the mapper, which can’t attribute them', () => {
    const t2 = 'I wonder whether the café was full or just closed.';
    const st = [
      s('S1', 'alternative', 'The writer considers that the café was full or just closed', ['whether the café was full or just closed'], { options: ['the café was full', 'just closed'], holder: 'the writer' }),
      s('S2', 'open question', 'Whether the café was full', ['whether the café was full'], { basis: 'the writer wonders' }),
    ];
    const reply = {
      elements: [el('cafe', 'place', 'café', ['café'])],
      forms: [
        { statement: 'S1', say: [f('alternatives', { question: 'S2', options: 'x | y', origin: 'source' })] },
        { statement: 'S2', say: [f('question', { about: 'cafe', asks: 'whether' })] },
      ],
      options: [
        { statement: 'S1', option: 'the café was full', say: [f('form', { what: 'cafe', feature: 'full' })] },
        { statement: 'S1', option: 'just closed', say: [f('form', { what: 'cafe', feature: 'closed' })] },
      ],
      suggested: [],
    };
    const g = interpret(fixture('T2', t2, st, reply).candidate, reply).grounded;
    expect(g.readings.map((r) => [r.origin, r.caption, r.statements.length])).toEqual([['text', 'the café was full', 1], ['text', 'just closed', 1]]);
    // The options are the text's own words, whatever the reply wrote.
    expect((g.mapping.representation.statements.find((x) => x.say.p === 'alternatives')!.say as unknown as { options: string[] }).options).toHaveLength(2);
    // Ali's (D010): the contract can't attribute them, so no reading, and the gap says why.
    const ali = interpret(FREE_TEXT_FIXTURES[4].candidate, FREE_TEXT_FIXTURES[4].forms).grounded;
    expect(ali.readings).toEqual([]);
    expect(ali.mapping.gaps.map((x) => x.why).join(' ')).toMatch(/can't say these are Ali's possibilities/);
  });

  it('keeps the AI’s suggestions out of the representation, each marked, each element named in its caption', () => {
    const g = base({
      elements: els,
      forms: [{ statement: 'S1', say: [f('sends', { from: 'sam', item: 'notes', to: 'caretaker' })] }],
      options: [],
      suggested: [
        { id: 'away', caption: 'The caretaker is on leave.', basis: 'no answer', elements: [], say: [f('apart', { a: 'caretaker', b: 'sam' })] },
        { id: 'made_up', caption: 'Something else.', basis: 'b', elements: [el('ghost', 'presence', 'figure', ['a ghost'])], say: [f('apart', { a: 'ghost', b: 'sam' })] },
      ],
    });
    expect(g.mapping.representation.statements.some((x) => x.id.startsWith('ai.'))).toBe(false);
    expect(g.readings.map((r) => [r.id, r.origin, r.statements.length])).toEqual([['ai.away', 'ai-suggested', 1], ['ai.made_up', 'ai-suggested', 0]]);
    expect(g.readingGaps.map((x) => x.why).join(' ')).toMatch(/aren't all in the text/);
    expect(g.readings[0].statements[0]).toMatchObject({ commitment: 'possible', basis: 'suggested by the AI: no answer' });
  });
});
