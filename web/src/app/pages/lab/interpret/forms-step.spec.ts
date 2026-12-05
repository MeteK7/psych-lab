import { KNOWN_LOOKS } from '../stage/semantic/depict';
import { FORMS_SCHEMA, LOOK_MEANINGS, formsPrompt } from './forms';
import { FORMS_PROMPT, FORMS_STEP_SCHEMA } from './forms-step';

/**
 * The generated forms-step.ts (TRACK-A: AI-generated, development only, not validated) must match its
 * source, so the run script sends exactly the prompt and schema the app's code describes.
 */
describe('Track A, Milestone B: the forms step as the run script sends it', () => {
  it('matches forms.ts and the generator’s looks: regenerate forms-step.ts when this fails', () => {
    expect(Object.keys(LOOK_MEANINGS)).toEqual(KNOWN_LOOKS);
    expect(FORMS_PROMPT).toBe(formsPrompt(LOOK_MEANINGS));
    expect(FORMS_STEP_SCHEMA).toEqual(FORMS_SCHEMA);
  });
});
