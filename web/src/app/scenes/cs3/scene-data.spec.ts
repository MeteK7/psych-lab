import type { Composed } from '../../shared/visual';
import { cs3States } from '../../pages/lab/cs3/cs3-states';
import pinned from './scene-data.json';

/**
 * CS3's pictures, pinned as scene data (2026-12-10, engine Stage 2): the composer they come from also
 * draws other situations, so a rule added for one must leave every CS3 picture exactly as it was
 * accepted. One fingerprint for each state: what is drawn and how it changes, never the words. Unlike
 * the screenshot baselines, this can't differ from one page load to the next. When a CS3 picture is
 * meant to change, update the fingerprints with the review that accepts it.
 */
export function fingerprint(c: Composed): string {
  const s = JSON.stringify(c.scene);
  let [a, b] = [0x811c9dc5, 0x1000193];
  for (let k = 0; k < s.length; k++) {
    a = Math.imul(a ^ s.charCodeAt(k), 0x01000193);
    b = Math.imul(b ^ s.charCodeAt(k), 0x5bd1e995) ^ (b >>> 13);
  }
  return [a, b].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

describe('CS3’s pictures, as scene data', () => {
  it('are exactly as pinned, in every state of every situation', () => {
    const now = Object.fromEntries(cs3States().map((s) => [s.key, fingerprint(s.composed())]));
    expect(now).toEqual(pinned);
  });
});
