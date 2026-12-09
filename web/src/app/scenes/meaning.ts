import type { RepElement, Representation, Statement } from '../shared/visual';

/**
 * A situation as meaning (2026-12-07, moved out of the Visual Lab for CS3, Phase B): the engine's own
 * contract (S12 `Representation`: elements, and statements each held as reported, implied, possible,
 * inferred or unknown), with each possible reading's own statements beside it, how each element can be
 * seen (an open word), and the words, by content key. The application's scenes are composed from it;
 * the Visual Lab's generator (pages/lab/stage/semantic/depict.ts) draws the same meanings its own way.
 */

/** A possible reading's own content: what would be so if it were the explanation. */
export interface Reading {
  elements: readonly RepElement[];
  statements: readonly Statement[];
  /** Looks for the reading's own elements. */
  looks?: Readonly<Record<string, string>>;
  /**
   * Who offers it: reviewed content (an exercise's readings), the text itself (an option it gives), or
   * the AI (a suggestion the text doesn't make). The stage never shows one as another.
   */
  origin?: 'content' | 'text' | 'ai-suggested';
}

export interface Meaning {
  id: string;
  name: string;
  theme: string;
  /** What happened, the questions it leaves, and the alternatives offered (S12 contract). */
  rep: Representation;
  /** How each element can be seen: an open word. */
  looks: Readonly<Record<string, string>>;
  /** The alternatives' options, each with its own content; the last may be left open. */
  readings: Readonly<Record<string, Reading>>;
  /** The reading held from the start. */
  first: string;
  /** Words, by content key (element ids, reading ids, and the stage's own keys). */
  words: Readonly<Record<string, string>>;
  /** How many statements of what happened never reached the representation (an interpreter's gaps): the side then says so rather than look empty. */
  gaps?: number;
}

/** Statements drawn: what the source holds, or offers as possible. Never interpreters' additions. */
const DRAWN: ReadonlySet<string> = new Set(['reported', 'implied', 'possible']);
const INTERPRETERS_ONLY: ReadonlySet<string> = new Set(['notices', 'expects', 'intends', 'releases', 'late']);
export const drawable = (s: Statement) => DRAWN.has(s.commitment) && !INTERPRETERS_ONLY.has(s.say.p);
