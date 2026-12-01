import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

// Where a run of the authoring script keeps its pictures (2026-12-01). The default request.json (the
// local test provider) writes to visual-exports/generated/ as before; a named request file writes to
// its own folder inside it (`full-set-a.json` → generated/full-set-a/), so one run never empties
// another's pictures. The attempt log stays one file for every run, in generated/.

export const EXPORTS = join(__dirname, '../../visual-exports');
export const GENERATED = join(EXPORTS, 'generated');

/** The request file a run reads: request.json, or the one VISUALS_REQUEST names, beside the script. */
export function requestFile(env: Readonly<Record<string, string | undefined>>): string {
  const file = env['VISUALS_REQUEST'] ?? 'request.json';
  if (!/^[a-z0-9-]+\.json$/.test(file)) throw new Error(`VISUALS_REQUEST names a .json file beside this script, not '${file.slice(0, 40)}'`);
  return file;
}

/** The folder a request file's run writes to. */
export function runDir(file: string): string {
  return file === 'request.json' ? GENERATED : join(GENERATED, file.replace(/\.json$/, ''));
}

/**
 * A reference picture a batch item names: a PNG inside visual-exports/, given relative to it
 * (`generated/full-set-a/stage.person-standing-2.light.png`). Anything else is refused before any
 * request is sent.
 */
export function readReference(path: string): { png: Uint8Array; path: string; sha256: string } {
  if (!/^[a-z0-9][a-z0-9./-]*\.png$/.test(path) || path.includes('..')) throw new Error(`a reference is a .png path inside visual-exports/, not '${path.slice(0, 60)}': nothing was sent`);
  const full = resolve(EXPORTS, path);
  if (!existsSync(full)) throw new Error(`the reference '${path}' doesn't exist: nothing was sent`);
  const inside = relative(realpathSync(EXPORTS), realpathSync(full));
  if (inside.startsWith('..') || inside.includes(`..${sep}`)) throw new Error(`the reference '${path}' isn't inside visual-exports/: nothing was sent`);
  const png = new Uint8Array(readFileSync(full));
  if (!(png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4e && png[3] === 0x47)) throw new Error(`the reference '${path}' isn't a PNG: nothing was sent`);
  return { png, path, sha256: createHash('sha256').update(png).digest('hex') };
}

/**
 * Whether a request file has already been run live: how many requests the attempt log records as
 * sent under its name, and when the first was. Undefined when it never has.
 */
export function earlierRun(file: string, attempts: string): { sent: number; first: string } | undefined {
  const sent = attempts
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      try {
        return JSON.parse(l) as { run?: string; outcome?: string; at?: string };
      } catch {
        return {};
      }
    })
    .filter((a) => a.run === file && a.outcome === 'sent');
  return sent.length ? { sent: sent.length, first: sent[0].at ?? 'an unknown time' } : undefined;
}
