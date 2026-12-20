import { ASKS, COMMITMENTS, PREDICATES } from '../shared/visual';
import { listSources, readSource } from '../shared/visual/testing/source-files';
import { audit } from '../pages/lab/study/pass-c-audit';

/**
 * The application's scenes (2026-12-07, CS3 Phase B): composed from meaning for an exercise, outside
 * both the Visual Lab and the engine. An exercise may depend on them, so they depend on neither the Lab
 * nor any exercise: only the engine's entry point, the content, Angular (for the source) and themselves.
 */
const FOLDER = 'src/app/scenes';

describe('the application’s scenes', () => {
  it('import only the engine’s entry point, the content, Angular and themselves: no Lab code, no exercise', async () => {
    const files = (await listSources(FOLDER)).filter((p) => p.endsWith('.ts') && !p.endsWith('.spec.ts'));
    expect(files.length).toBeGreaterThan(5);
    const allowed = (spec: string) => spec.startsWith('./') || spec === '../meaning' || spec === '../in-place' || spec === '../objects' || /^(\.\.\/)+shared\/visual$/.test(spec) || /^(\.\.\/)+content(\/cs-not-enough-v5)?$/.test(spec) || spec === '@angular/core';
    const bad: string[] = [];
    for (const path of files) {
      const code = await readSource(path);
      const specs = [...code.matchAll(/^(?:import|export)\b[^;]*?\bfrom\s+'([^']+)'/gm), ...code.matchAll(/\bimport\(\s*'([^']+)'\s*\)/g)].map((m) => m[1]);
      for (const spec of specs) if (!allowed(spec)) bad.push(`${path} imports ${spec}`);
    }
    expect(bad).toEqual([]);
  });

  it('name no domain in what they share: the meaning passes the engine’s domain-word audit', async () => {
    // As rule 12d: the contract's own vocabulary is structure. The objects name everyday things by what
    // they are (a calendar, a card), so only the shared meaning is held to the audit here; the in-place
    // composition is audited in its own spec.
    const vocabulary = new Set<string>([...COMMITMENTS, ...ASKS, ...Object.keys(PREDICATES), 'own', 'side', 'behind', 'above', 'within', 'front']);
    const src = await readSource(`${FOLDER}/meaning.ts`);
    expect(audit({ 'meaning.ts': src }).filter((h) => !vocabulary.has(h.word)).map((h) => `${h.line} ${h.word}: ${h.text}`)).toEqual([]);
  });
});
