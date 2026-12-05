import { expect, test } from '@playwright/test';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { Draft, GenerateRequest, generateDrafts } from '../../src/app/shared/visual/assets/generate';
import { catalogueProblems } from '../../src/app/shared/visual/assets/manifest';
import { jpegToPng } from './browser-png';
import { ProviderChoice, providerFor } from './providers';
import { GENERATED, earlierRun, readReference, requestFile, runDir } from './run-dir';
import { projectBudget } from '../paid/ledger-files';

// The authoring script for generated pictures (Visual System M7 stage C, `npm run visuals:generate`).
// It reads request.json beside it: a provider (and, for a live provider, its model and caps), then
// either one request (an asset id, a seed, the content key of the text alternative, and a brief of
// words from the fixed lists) or a `batch` of them. It asks the provider, checks what comes back, and
// writes each picture with a draft manifest entry to web/visual-exports/generated/ (not committed),
// in a folder of its own for a named request file (run-dir.ts), with every attempt in attempts.jsonl.
// A batch item may name a `reference`: an earlier draft a person picked, sent with that item's
// requests as a picture to match the style of (read and checked before anything is sent). It runs on the authoring machine only, as a Playwright run for
// the TypeScript, with no browser and no server. A draft becomes an asset the app can use only when a
// person copies its files to web/public/visuals/, enters it in the catalogue and records their review.

// A browser page, only to re-encode a JPEG the provider gets back as a PNG (canvas decode and encode).
test.use({ channel: 'msedge' });

test('generate drafts', async ({ page }) => {
  // A live provider takes seconds a picture: the run has 20 minutes, not the test default of 30 seconds.
  test.setTimeout(20 * 60_000);
  const toPng = (jpeg: Uint8Array) => jpegToPng(page, jpeg);
  // request.json by default (the local test provider); another file beside it when VISUALS_REQUEST names one.
  const file = requestFile(process.env);
  const OUT = runDir(file);
  const request = JSON.parse(readFileSync(join(__dirname, file), 'utf8')) as ProviderChoice & Partial<GenerateRequest> & { batch?: (GenerateRequest & { reference?: string })[] };
  const requests: (GenerateRequest & { reference?: string })[] = request.batch ?? [request as GenerateRequest];
  // A live request file is used once: an approval is for one run of it. Run again (Run B was, by
  // mistake, 2026-12-01: twice the approved requests), it is refused before anything is sent; a new
  // run needs a new file, with its own approval.
  const logFile = join(GENERATED, 'attempts.jsonl');
  const earlier = request.provider === 'local-test' ? undefined : earlierRun(file, existsSync(logFile) ? readFileSync(logFile, 'utf8') : '');
  if (earlier) throw new Error(`${file} has already been run (${earlier.sent} request(s) sent, the first at ${earlier.first}). A request file is used once: a new run needs a new file, with its own approval. Nothing was sent.`);
  // Every reference is read and checked first: a wrong path stops the run before any request.
  const references = new Map(requests.filter((r) => r.reference).map((r) => [r.id, readReference(r.reference!)]));

  // Pictures already in the run's folder are kept, moved aside into earlier-<time>/, never deleted:
  // they may have been paid for. The other runs' folders inside generated/ stay as they are.
  mkdirSync(OUT, { recursive: true });
  const old = readdirSync(OUT).filter((name) => name !== 'attempts.jsonl' && !statSync(join(OUT, name)).isDirectory());
  if (old.length) {
    const aside = join(OUT, `earlier-${new Date().toISOString().replace(/[:.]/g, '-')}`);
    mkdirSync(aside);
    for (const name of old) renameSync(join(OUT, name), join(aside, name));
  }
  const log = (a: unknown) => appendFileSync(join(GENERATED, 'attempts.jsonl'), JSON.stringify({ run: file, ...(a as object) }) + '\n');
  // No provider by that name: nothing runs, and the script says so.
  // Spent under the approval its request file names, within that approval's limits across every run.
  const budget = request.provider === 'local-test' ? undefined : projectBudget(request.approval, 'visual-generate', file);
  const provider = providerFor(request, process.env, log, toPng, budget);
  const drafts: Draft[] = [];
  const written = new Map<string, { bytes: number; sha256: string }>();
  // Each brief's drafts are written as soon as they come back, with the record so far: a run that
  // stops part-way (an error, a cap, a timeout) keeps every picture already paid for.
  for (const r of requests) {
    const reference = references.get(r.id);
    // The reference goes with this item's requests only; a provider that can't take one (local-test) ignores it.
    const withRef = reference && provider ? { ...provider, generate: (q: Parameters<typeof provider.generate>[0]) => provider.generate({ ...q, reference } as never) } : provider;
    const got = await generateDrafts(withRef, r);
    for (const draft of got)
      for (const file of draft.files) {
        // An entry's path is where the file would live once adopted (visuals/generated/…).
        const target = join(OUT, file.path.replace(/^visuals\/generated\//, ''));
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, file.data);
        const entry = [draft.entry.files.light, draft.entry.files.dark].find((f) => f.path === file.path)!;
        written.set(file.path, { bytes: file.data.length, sha256: entry.sha256 });
      }
    drafts.push(...got);
    writeFileSync(join(OUT, 'drafts.json'), JSON.stringify({ request, entries: drafts.map((d) => d.entry) }, null, 2) + '\n');
  }
  const entries = drafts.map((d) => d.entry);
  // Every draft passes the manifest's own checks against the files just written; the text alternative is a person's to write.
  expect(catalogueProblems(entries, (path) => written.get(path) ?? null, () => 'To be written by a person.')).toEqual([]);
  expect(entries.every((e) => e.status === 'draft' && !e.review)).toBe(true);
  writeFileSync(join(OUT, 'drafts.json'), JSON.stringify({ request, entries }, null, 2) + '\n');
  console.log(`Wrote ${entries.length} draft(s) from provider '${request.provider}' to ${OUT}`);
});
