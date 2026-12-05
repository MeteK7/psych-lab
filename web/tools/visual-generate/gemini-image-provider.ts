import type { Candidate, ImageProvider } from '../../src/app/shared/visual/assets/generate';

// The Gemini image provider for the authoring script (2026-11-30, docs/visual-stage-art.md). It
// makes the stage's prepared artwork once, at authoring time, as drafts a person reviews. It never
// runs in the app (the app can't import the generation path), and it never runs by itself: a person
// starts `npm run visuals:generate` with request.json naming it, the model, the caps and the
// subjects, and GEMINI_API_KEY set in that window. Every live run needs your approval first (the
// model, the exact prompts, the number of requests and the cost ceiling).
//
// What it sends: the fixed style below and one fixed phrase per subject from the brief's closed
// list, and, for a batch item that names one, a reference picture: an earlier generated draft a
// person picked (never a photo, never anything a person wrote). No sentence from anyone, no exercise
// content, no personal data. The key stays in the client.

/**
 * The image models it may ask (Gemini API pricing page, Standard paid tier): the price of one output
 * image at its size; per million tokens, the input price and the text-and-thinking output price; an
 * allowance per request for the input and thinking tokens, which the caps count until the reply says
 * what was used; and the thinking level asked for, if any.
 */
export const IMAGE_MODELS = {
  'gemini-nano-banana-2.1': {
    usdPerImage: 0.0336,
    usdPerMillionIn: 1.5,
    usdPerMillionTextOut: 7.5,
    allowanceUsd: 0.01,
    size: '1K',
    // The pilot's model thought at 'minimal' by default; this one defaults to 'medium', billed as text
    // output. 'minimal' keeps the like-for-like with the pilot and the cost of a request predictable.
    thinkingLevel: 'MINIMAL',
    checked:
      "2026-12-01, the pricing page: 'Output images at 1K (1024x1024px) consume 1120 tokens and are equivalent to $0.0336 per image'; input $1.50 per 1M tokens (text/image/video); output $7.50 per 1M tokens (text and thinking). GA 2026-10-06 (changelog). The image-generation page: thinking levels minimal, medium, high, default medium; up to 4 character reference images.",
  },
  'gemini-3.1-flash-image': {
    usdPerImage: 0.067,
    usdPerMillionIn: 0.5,
    usdPerMillionTextOut: 3,
    allowanceUsd: 0,
    size: '1K',
    thinkingLevel: undefined,
    checked:
      '2026-12-01: the models page lists it as stable (GA 2026-05-28); the pricing page gives $0.067 per 1K image. The preview id was due to shut down 2026-06-25. The changelog (2026-10-06) marks this id deprecated, with no shutdown date, in favour of gemini-nano-banana-2.1.',
  },
} as const;
export type ImageModel = keyof typeof IMAGE_MODELS;

/**
 * The stage's art direction, the same for every picture (docs/visual-stage-art.md): flat, three greys
 * on white so the tracer can sort the tones, faceless and neutral, no text, one subject, side view.
 */
export const STYLE_PROMPT =
  'Flat vector-style illustration of exactly one subject, centred, side view, full figure, on a plain pure white background. ' +
  'Use only three flat tones of neutral grey: dark grey for the main shapes, mid grey for the side away from the light, light grey for highlights. ' +
  'No outlines, no gradients, no shadows on the ground, no texture, no text, no letters, no logos, no faces or facial features. ' +
  'Simple, rounded, modern shapes with clear silhouettes. Leave generous white space around the subject.';

/** One fixed phrase per subject of the brief's closed list. A subject without one is refused. */
export const SUBJECT_PROMPTS: Readonly<Record<string, string>> = {
  'person-standing': 'An adult standing upright and relaxed, arms at the sides, facing right.',
  'person-seated': 'An adult sitting on a simple chair facing right, hands resting forward as if at a desk.',
  'person-walking': 'An adult walking to the right mid-stride, carrying a small bag in one hand.',
  'person-holding': 'An adult standing facing right, holding a smartphone in front of the chest and looking at it.',
  'person-seated-b': 'An adult with short curly hair, wearing a plain jumper, sitting on a simple chair facing right, hands resting forward as if at a desk.',
  'person-seated-c': 'An adult with long hair tied back, wearing a loose button-up shirt, sitting on a simple chair facing right, hands resting forward as if at a desk.',
  'person-pointing': 'An adult standing facing right, one arm raised straight forward at shoulder height with the hand open, as if placing a note on a wall board.',
  phone: 'A smartphone standing upright, seen straight from the front, its blank light grey screen filling most of the front.',
  laptop: 'An open laptop seen from the front, blank screen.',
  desk: 'A simple office desk seen from the front, nothing on it.',
  chair: 'A simple office chair seen from the side, facing right.',
  bag: 'A small shopping bag with handles.',
  parcel: 'A closed cardboard parcel with a strip of tape.',
  calendar: 'A wall calendar page with a grid of empty squares.',
};

/**
 * Said with a reference picture: take its look, not its pose or person. Team variants (seated-b,
 * seated-c) differ from it by their phrase's hair and clothing only.
 */
export const REFERENCE_PROMPT =
  'The attached picture is a reference for the drawing style only: match its flat greys, proportions, body build and level of detail, but draw a new picture of the subject described, in its own pose.';

/** The caps a run keeps: refused before the request that would pass either. */
export interface Caps {
  maxRequests: number;
  ceilingUsd: number;
}

/** What the provider needs of the SDK client (`@google/genai`'s `models.generateContent`). */
export interface ImageClient {
  models: {
    generateContent(request: { model: string; contents: string | readonly Content[]; config: Record<string, unknown> }): Promise<{
      candidates?: readonly { content?: { parts?: readonly { inlineData?: { data?: string; mimeType?: string } }[] } }[];
      usageMetadata?: Usage;
    }>;
  };
}

/** One turn of the request, as the SDK takes it: a picture and words. */
export interface Content {
  role: 'user';
  parts: readonly ({ inlineData: { mimeType: 'image/png'; data: string } } | { text: string })[];
}

/** What the reply says it used (`usageMetadata`), as far as the price needs. */
export interface Usage {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  candidatesTokensDetails?: readonly { modality?: string; tokenCount?: number }[];
}

/** A reference picture for a request: its bytes, and where it came from (recorded with each attempt). */
export interface Reference {
  png: Uint8Array;
  path: string;
  sha256: string;
}

/**
 * What a reply cost, from what it says it used: the input, the thinking and any text at their token
 * prices, and the image tokens at the image price (1120 tokens a 1K image, so the per-image price).
 * Undefined when the reply doesn't say.
 */
export function costOf(model: ImageModel, u: Usage | undefined): number | undefined {
  if (!u || u.promptTokenCount === undefined) return undefined;
  const m = IMAGE_MODELS[model];
  const details = u.candidatesTokensDetails ?? [];
  const imageTokens = details.filter((d) => d.modality === 'IMAGE').reduce((s, d) => s + (d.tokenCount ?? 0), 0);
  // Output tokens the breakdown doesn't list (Run A, 2026-12-01: 1,363–1,394 output tokens, 1,120 of
  // them listed as image, no thinking count) are counted at the text-and-thinking price.
  const listed = details.reduce((s, d) => s + (d.tokenCount ?? 0), 0);
  const unlisted = details.length ? Math.max(0, (u.candidatesTokenCount ?? 0) - listed) : 0;
  const otherTokens = details.filter((d) => d.modality !== 'IMAGE').reduce((s, d) => s + (d.tokenCount ?? 0), 0) + unlisted;
  // Without the breakdown, every output token is counted as image, which is the dearer reading.
  const images = details.length ? imageTokens : (u.candidatesTokenCount ?? 0);
  const usd = (u.promptTokenCount * m.usdPerMillionIn + ((u.thoughtsTokenCount ?? 0) + otherTokens) * m.usdPerMillionTextOut) / 1e6 + (images / 1120) * m.usdPerImage;
  return Math.round(usd * 1e5) / 1e5;
}

export interface Attempt {
  at: string;
  model: string;
  subject: string;
  seed: string;
  request: number;
  /** The run's spend so far, with this request at its estimate (the image price plus the allowance). */
  estimatedUsd: number;
  /** The reference picture sent with it, if any. */
  reference?: { path: string; sha256: string };
  /** On an answered request: what the reply says it used, and what that cost. */
  usage?: Usage;
  costUsd?: number;
  /** `sent`: written just before the request goes out, so one cut short (a timeout) is still on record. */
  outcome: 'sent' | 'image' | 'no-image' | 'refused' | 'error';
  note?: string;
}

/** A provider that can take a reference picture with a request (the authoring script passes it per batch item). */
export type ReferenceProvider = ImageProvider & {
  generate(request: { brief: { subject: string }; seed: string; reference?: Reference }): Promise<readonly Candidate[]>;
};

/** What the provider needs of an approval's budget (web/tools/paid/ledger.ts `Budget`): reserve, then settle. */
export interface Spending {
  before(model: string, estimateUsd: number): string;
  after(key: string, model: string, costUsd: number | undefined, failed?: boolean, note?: string): void;
}

/** A PNG's width and height, from its header. */
function pngSize(png: Uint8Array): { width: number; height: number } {
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: v.getUint32(16), height: v.getUint32(20) };
}

/** What a failed request means, in words that never include the key. */
export function failure(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e);
  if (/\b429\b|RESOURCE_EXHAUSTED|quota|rate/i.test(text)) return 'quota or rate limit reached: no further requests in this run';
  if (/billing|PERMISSION_DENIED|\b403\b/i.test(text)) return 'refused by the service: check the AI Studio project’s billing and the key’s access';
  if (/\b404\b|not found|NOT_FOUND/i.test(text)) return 'the model was not found: check its id on the models list';
  if (/timeout|timed out|ETIMEDOUT|aborted/i.test(text)) return 'the request timed out';
  return 'the request failed';
}

/**
 * The provider. Each `generate` asks `perBrief` pictures, one request each, keeping the caps across
 * the whole run: the request that would pass the request count or the cost ceiling is never sent.
 * The spend is counted at each reply's reported cost, or at the estimate (the image price plus the
 * allowance) where a reply doesn't say, so a dearer request than expected brings the stop sooner.
 * A request may carry a reference picture (`reference`), sent before the words.
 * The generate-content endpoint can't be asked for a format, and may answer in JPEG (found on the
 * pilot's first request, 2026-12-01): `toPng` re-encodes such a picture as a PNG (the authoring
 * script does it in its browser page). Without it, or for any other format, the run stops.
 */
export function geminiImageProvider(
  client: ImageClient,
  model: ImageModel,
  caps: Caps,
  perBrief: number,
  log: (a: Attempt) => void,
  toPng?: (jpeg: Uint8Array) => Promise<Uint8Array>,
  budget?: Spending,
): ReferenceProvider {
  const m = IMAGE_MODELS[model];
  const estimate = m.usdPerImage + m.allowanceUsd;
  let sent = 0;
  let spent = 0;
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    id: 'gemini-image',
    licence: `Generated with ${model} (Google Gemini API); used under the Gemini API terms. Draft until reviewed.`,
    async generate({ brief, seed, reference }: { brief: { subject: string }; seed: string; reference?: Reference }): Promise<readonly Candidate[]> {
      const subject = brief.subject;
      const phrase = SUBJECT_PROMPTS[subject];
      if (!phrase) throw new Error(`no prompt phrase for the subject '${subject}': nothing was sent`);
      const out: Candidate[] = [];
      for (let k = 0; k < perBrief; k++) {
        const request = sent + 1;
        const base: Omit<Attempt, 'outcome'> = {
          at: new Date().toISOString(),
          model,
          subject,
          seed: `${seed}-${k + 1}`,
          request,
          estimatedUsd: round(spent + estimate),
          ...(reference ? { reference: { path: reference.path, sha256: reference.sha256 } } : {}),
        };
        if (request > caps.maxRequests || spent + estimate > caps.ceilingUsd) {
          log({ ...base, outcome: 'refused', note: `the caps (${caps.maxRequests} requests, $${caps.ceilingUsd}) would be passed: not sent` });
          throw new Error(`stopped before request ${request}: the run's caps would be passed`);
        }
        // The approval's limits, across every run (docs/paid-requests): refused here, before it is sent.
        let key: string | undefined;
        try {
          key = budget?.before(model, round(estimate));
        } catch (e) {
          log({ ...base, outcome: 'refused', note: e instanceof Error ? e.message : String(e) });
          throw e;
        }
        sent = request;
        log({ ...base, outcome: 'sent' });
        let response: Awaited<ReturnType<ImageClient['models']['generateContent']>>;
        try {
          response = await client.models.generateContent({
            model,
            contents: reference
              ? [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/png', data: Buffer.from(reference.png).toString('base64') } }, { text: `${STYLE_PROMPT} ${REFERENCE_PROMPT} ${phrase}` }] }]
              : `${STYLE_PROMPT} ${phrase}`,
            // No seed is sent: the image docs don't list one, and a refused field would waste the request.
            config: {
              responseModalities: ['IMAGE'],
              imageConfig: { aspectRatio: '1:1', imageSize: m.size },
              ...(m.thinkingLevel ? { thinkingConfig: { thinkingLevel: m.thinkingLevel } } : {}),
            },
          });
        } catch (e) {
          // A failed request is counted at its estimate: whether it was billed isn't known here.
          spent += estimate;
          if (key) budget!.after(key, model, undefined, true, failure(e));
          log({ ...base, outcome: 'error', note: failure(e) });
          throw new Error(`request ${request} failed: ${failure(e)}`);
        }
        const cost = costOf(model, response.usageMetadata);
        spent += cost ?? estimate;
        if (key) budget!.after(key, model, cost);
        const used = { ...(response.usageMetadata ? { usage: response.usageMetadata } : {}), ...(cost !== undefined ? { costUsd: cost } : {}) };
        const parts = response.candidates?.[0]?.content?.parts ?? [];
        const usable = (mime?: string) => mime === 'image/png' || (mime === 'image/jpeg' && !!toPng);
        const found = parts.find((p) => p.inlineData?.data && usable(p.inlineData.mimeType))?.inlineData;
        if (!found?.data) {
          // Not what was asked for: the run stops here rather than spend the rest of its requests the same way.
          const got = parts.map((p) => p.inlineData?.mimeType ?? 'text').join(', ') || 'nothing';
          log({ ...base, ...used, outcome: 'no-image', note: `the response held no usable picture (it held: ${got}); the run stops` });
          throw new Error(`request ${request} held no usable picture (it held: ${got}): the run stops`);
        }
        const bytes = Uint8Array.from(Buffer.from(found.data, 'base64'));
        const png = found.mimeType === 'image/png' ? bytes : await toPng!(bytes);
        const { width, height } = pngSize(png);
        // One picture for both grounds: it is traced into themed parts afterwards (trace-drafts.spec.ts).
        out.push({ format: 'png', width, height, light: png, dark: png });
        log({ ...base, ...used, outcome: 'image', ...(found.mimeType === 'image/png' ? {} : { note: `answered in ${found.mimeType}; re-encoded as PNG` }) });
      }
      return out;
    },
  };
}
