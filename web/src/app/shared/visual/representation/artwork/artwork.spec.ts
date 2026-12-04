import { composeScene, lookupOf } from '../../composition/compose';
import { validateScene } from '../../composition/validate';
import { ART_FORMS, ARTWORK, anchorAt, artworkProblems, boxOf, placeAsset } from './index';

/**
 * The approved artwork library (2026-12-01): every asset is approved, reviewed, traceable to how it
 * was made, licensed, placeable, and draws a valid scene in the shaded material, open or not.
 */
describe('S12 prepared artwork: the approved library', () => {
  it('holds ten approved assets, each with its review, provenance, licence, anchor and silhouette', () => {
    expect(ART_FORMS).toHaveLength(10);
    expect(ART_FORMS.flatMap((f) => artworkProblems(ARTWORK[f]))).toEqual([]);
    // Each was generated, and every figure but the reference was made with the reference picked first.
    for (const f of ART_FORMS) expect(ARTWORK[f].origin.kind, f).toBe('generated');
    const withReference = ART_FORMS.filter((f) => { const o = ARTWORK[f].origin; return o.kind === 'generated' && o.reference; });
    expect(withReference.every((f) => f.startsWith('figure-') && f !== 'figure-standing')).toBe(true);
  });

  it('refuses a draft, or an asset with no review or provenance', () => {
    const draft = { ...ARTWORK.box, status: 'draft' as const, review: undefined };
    expect(artworkProblems(draft)).toEqual([`${draft.id}: not approved`, `${draft.id}: no review record (who, and when)`]);
    const unknown = { ...ARTWORK.box, origin: { kind: 'generated' as const, provider: '', model: '', brief: {}, seed: '' } };
    expect(artworkProblems(unknown)).toEqual([`${unknown.id}: incomplete provenance`]);
  });

  it('places every asset by its foot, as tall as asked, and the scene is valid; open, only its silhouette, dashed', () => {
    const els = ART_FORMS.flatMap((f, k) => placeAsset(ARTWORK[f], f, [60 + k * 90, 300], 'foot', 120, 'context', ['t'], 'A prepared asset.'));
    const open = placeAsset(ARTWORK['figure-standing'], 'open', [940, 300], 'foot', 120, 'context', ['t'], 'Not yet known.', false, true);
    expect(open).toHaveLength(1);
    expect(open[0].kind === 'shape' && open[0].style).toEqual({ role: 'context', line: 'fine', dash: 'tentative' });
    const c = composeScene({ id: 'test.artwork', version: 1, theme: 'cognitive', size: { width: 1000, height: 320 }, layers: [{ id: 'forms', plane: 'subject', elements: [...els, ...open] }], alt: 'The library.' });
    expect(validateScene(c.scene, lookupOf(c))).toEqual([]);
    // Scaled by the drawn figure, not its canvas: the foot lands where asked and the top 120 above it.
    const a = ARTWORK['figure-seated'];
    const b = boxOf(a);
    expect(anchorAt(a, 'foot', [100, 300], 'foot', 120)).toEqual([100, 300]);
    const top = anchorAt({ ...a, anchors: { ...a.anchors, top: [a.anchors['foot'][0], b.y0] } }, 'top', [100, 300], 'foot', 120)!;
    expect(300 - top[1]).toBeCloseTo((120 * (a.anchors['foot'][1] - b.y0)) / (b.y1 - b.y0), 6);
  });

  it('finds the hand of the reaching and holding figures, and the screen of the handheld, in the pictures themselves', () => {
    expect(ARTWORK['figure-reaching'].anchors['reach']).toBeDefined();
    expect(ARTWORK['figure-holding'].anchors['reach']).toBeDefined();
    expect(ARTWORK.handheld.anchors['screen-tl']).toBeDefined();
    expect(ARTWORK.handheld.anchors['screen-br']).toBeDefined();
  });
});
