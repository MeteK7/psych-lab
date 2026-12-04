import { GoogleGenAI } from '@google/genai';

import type { ImageProvider } from '../../src/app/shared/visual/assets/generate';
import { geminiClientOptions, geminiKey } from '../../src/app/pages/lab/interpret/providers/gemini';
import { Attempt, Caps, IMAGE_MODELS, ImageClient, ImageModel, ReferenceProvider, Spending, geminiImageProvider } from './gemini-image-provider';
import { LOCAL_TEST_PROVIDER } from './local-test-provider';

// The providers the authoring script may use (Visual System M7 stage C).
//
// - `local-test`: a fixed, hand-written picture, with no network. The default in request.json.
// - `gemini-image` (2026-11-30, docs/visual-stage-art.md): the stage's prepared artwork. It is built
//   only when request.json names it with a listed model and both caps, and GEMINI_API_KEY is set in
//   the window. Each live run needs your approval first: nothing here starts one.

/** What request.json says about the provider, beside the brief. */
export interface ProviderChoice {
  provider: string;
  model?: string;
  caps?: Caps;
  /** Pictures asked per brief (each one request). */
  perBrief?: number;
  /** The approval its requests are spent under (docs/paid-requests/approvals.json). A live provider needs one. */
  approval?: string;
}

export const PROVIDERS: Readonly<Record<string, ImageProvider>> = {
  [LOCAL_TEST_PROVIDER.id]: LOCAL_TEST_PROVIDER,
};

/** The provider request.json names, or undefined (nothing runs, and the script says so). */
export function providerFor(choice: ProviderChoice, env: Readonly<Record<string, string | undefined>>, log: (a: Attempt) => void, toPng?: (jpeg: Uint8Array) => Promise<Uint8Array>, budget?: Spending): ImageProvider | ReferenceProvider | undefined {
  if (choice.provider !== 'gemini-image') return PROVIDERS[choice.provider];
  if (!choice.model || !(choice.model in IMAGE_MODELS)) throw new Error(`the model '${choice.model ?? ''}' isn't listed (${Object.keys(IMAGE_MODELS).join(', ')}): nothing was sent`);
  if (!choice.approval || !budget) throw new Error('a live run names the approval it is spent under ("approval" in its request file, docs/paid-requests/approvals.json): nothing was sent');
  const caps = choice.caps;
  if (!caps || !(caps.maxRequests > 0) || !(caps.ceilingUsd > 0)) throw new Error('a live run needs both caps, maxRequests and ceilingUsd, in request.json: nothing was sent');
  const key = geminiKey(env);
  const client = new GoogleGenAI(geminiClientOptions(key, 120_000) as never) as unknown as ImageClient;
  return geminiImageProvider(client, choice.model as ImageModel, caps, choice.perBrief ?? 1, log, toPng, budget);
}
