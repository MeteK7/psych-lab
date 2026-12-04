import type { CandidateAccount } from './account';
import type { FormsReply, Grounded } from './forms';
import { ground } from './forms';
import type { Validation } from './validate';
import { validate } from './validate';

/**
 * STUDY CODE, Track A (TRACK-A: AI-generated, development only, not validated). Milestone B: the
 * free-text pipeline's offline half, from the two replies (the candidate account and the forms reply,
 * from a model or from a fixture) to a grounded, mapped interpretation:
 *
 *   candidate account → validate (existing: categories computed, only lowered)
 *                     → ground (forms checked against the text and the statements)
 *                     → map (existing: the contract's check, licences, holders; gaps logged)
 *
 * The scene comes after, from `meaningOf` (stage/semantic/from-text.ts). No model, no network: the
 * replies come in already made.
 */
export interface Interpreted {
  candidate: CandidateAccount;
  validation: Validation;
  grounded: Grounded;
}

export function interpret(candidate: CandidateAccount, forms: FormsReply): Interpreted {
  const validation = validate(candidate);
  return { candidate, validation, grounded: ground(candidate, validation, forms) };
}
