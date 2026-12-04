import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AssetEntry } from '../../src/app/shared/visual/assets/manifest';
import { OUTLINE_OPTIONS, Pt, TRACE_OPTIONS, TraceData, VectorAsset, footOf, fromTrace, outlineFromTrace, reachOf, screenOf, toneTable } from '../../src/app/shared/visual/representation/artwork/format';
import { requestFile, runDir } from './run-dir';

// The tracing step (2026-11-30, docs/visual-stage-art.md), run after `generate drafts` in the same
// `npm run visuals:generate`. For each PNG draft just written, it traces the picture into the three
// tones with imagetracerjs (Unlicense), in a browser page so the PNG can be read, and writes a draft
// vector asset beside it (`<id>.vector.json`) for a person to review. Nothing goes anywhere: no
// network, and nothing reaches the app until a person adopts it. Skipped when there's no PNG draft.
//
// Found in the picture (vector-trace.ts), for a person to check on the stage, not taken on trust:
// - `foot`: the bottom centre of the subject, where it stands;
// - `reach`: the frontmost point in the upper half (pointing and holding people), where the raised hand is;
// - `screen-tl`, `screen-br`: the largest light region (phone, laptop), where a screen's content goes;
// - the silhouette (`outline`), traced from the picture made black on white.
// Beside each, `<id>.preview.json`: the original picture at 512 px, for the Lab to show next to the trace.

const TRACER = join(__dirname, '../../node_modules/imagetracerjs/imagetracer_v1.2.6.js');
// A raised or holding hand: where `reach` means something (elsewhere it would mark a hip or a swinging hand).
const REACHING = new Set(['person-pointing', 'person-holding']);
const SCREENS = new Set(['phone', 'laptop']);

test.use({ channel: 'msedge' });

test('trace PNG drafts into vector assets', async ({ page }) => {
  test.setTimeout(10 * 60_000);
  const OUT = runDir(requestFile(process.env));
  const record = join(OUT, 'drafts.json');
  const recorded = existsSync(record) ? (JSON.parse(readFileSync(record, 'utf8')) as { request: { batch?: { id: string; reference?: string }[] }; entries: AssetEntry[] }) : undefined;
  const pngs = (recorded?.entries ?? []).filter((e) => e.files.light.path.endsWith('.png'));
  test.skip(!pngs.length, 'no PNG drafts to trace');
  // The reference each draft was made with, from the attempt log (its path and checksum).
  const attempts = existsSync(join(OUT, '..', 'attempts.jsonl')) ? readFileSync(join(OUT, '..', 'attempts.jsonl'), 'utf8') : '';

  await page.setContent('<canvas></canvas>');
  await page.addScriptTag({ path: TRACER });
  for (const entry of pngs) {
    const bytes = readFileSync(join(OUT, entry.files.light.path.replace(/^visuals\/generated\/(?:[a-z0-9-]+\/)?/, '')));
    const traced = await page.evaluate(
      async ({ src, outline }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.querySelector('canvas')!;
        [canvas.width, canvas.height] = [img.naturalWidth, img.naturalHeight];
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const tracer = (window as unknown as { ImageTracer: { imagedataToTracedata(d: ImageData, o: object): unknown } }).ImageTracer;
        // The silhouette: every pixel that isn't the white ground made black, the rest white, then traced.
        const bw = new ImageData(new Uint8ClampedArray(data.data), data.width, data.height);
        for (let i = 0; i < bw.data.length; i += 4) {
          const v = bw.data[i] + bw.data[i + 1] + bw.data[i + 2] < 3 * 236 ? 0 : 255;
          [bw.data[i], bw.data[i + 1], bw.data[i + 2], bw.data[i + 3]] = [v, v, v, 255];
        }
        const silhouette = tracer.imagedataToTracedata(bw, outline);
        // The original at 512 px, for the Lab to show beside the trace.
        const small = document.createElement('canvas');
        [small.width, small.height] = [512, Math.round((512 * data.height) / data.width)];
        small.getContext('2d')!.drawImage(img, 0, 0, small.width, small.height);
        const pixels = btoa(Array.from(data.data, (v) => String.fromCharCode(v)).join(''));
        return { silhouette, preview: small.toDataURL('image/jpeg', 0.85), width: data.width, height: data.height, pixels };
      },
      { src: `data:image/png;base64,${bytes.toString('base64')}`, outline: OUTLINE_OPTIONS },
    );
    const px = { width: traced.width, height: traced.height, data: Buffer.from(traced.pixels, 'base64') };
    // The picture's own greys, mapped to the tones as wholes (toneTable), then traced with the fixed palette.
    const table = Array.from(toneTable(px));
    const trace = await page.evaluate(
      ({ table, options }) => {
        const canvas = document.querySelector('canvas')!;
        const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < data.data.length; i += 4) {
          const v = table[Math.round((data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3)];
          [data.data[i], data.data[i + 1], data.data[i + 2], data.data[i + 3]] = [v, v, v, 255];
        }
        const tracer = (window as unknown as { ImageTracer: { imagedataToTracedata(d: ImageData, o: object): unknown } }).ImageTracer;
        return tracer.imagedataToTracedata(data, options);
      },
      { table, options: TRACE_OPTIONS },
    );
    const origin = entry.origin.kind === 'generated' ? entry.origin : null;
    const subject = origin?.brief?.['subject'] ?? '';
    const anchors: Record<string, Pt> = {};
    const foot = footOf(px);
    if (foot) anchors['foot'] = foot;
    const reach = REACHING.has(subject) ? reachOf(px) : undefined;
    if (reach) anchors['reach'] = reach;
    const screen = SCREENS.has(subject) ? screenOf(px) : undefined;
    if (screen) [anchors['screen-tl'], anchors['screen-br']] = [screen.tl, screen.br];
    const reference = attempts
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l) as { subject?: string; seed?: string; reference?: { path: string; sha256: string } })
      .reverse()
      .find((a) => a.subject === subject && a.reference && a.seed?.startsWith(origin?.seed ?? '\0'))?.reference;
    const asset: VectorAsset = {
      ...fromTrace(trace as TraceData, {
        id: entry.id,
        version: entry.version,
        anchors,
        origin: {
          kind: 'generated',
          provider: origin?.provider ?? 'unknown',
          model: entry.licence.match(/with ([\w.-]+)/)?.[1] ?? 'unknown',
          brief: origin?.brief ?? {},
          seed: origin?.seed ?? '',
          ...(reference ? { reference } : {}),
        },
        rights: entry.licence,
        status: 'draft',
      }),
      outline: outlineFromTrace(traced.silhouette as TraceData),
    };
    expect(asset.parts.length, `${entry.id}: traced into at least one tone`).toBeGreaterThan(0);
    expect(asset.outline, `${entry.id}: a silhouette`).toBeTruthy();
    writeFileSync(join(OUT, `${entry.id}.vector.json`), JSON.stringify(asset, null, 1) + '\n');
    writeFileSync(join(OUT, `${entry.id}.preview.json`), JSON.stringify({ id: entry.id, src: traced.preview }) + '\n');
    console.log(`Traced ${entry.id}: ${asset.parts.map((p) => p.tone).join(', ')}, outline; anchors ${Object.keys(anchors).join(', ')}`);
  }
});
