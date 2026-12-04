import type { SceneElement } from '../../composition/scene';
import type { StyleRef } from '../../styling/vocabulary';
import { path } from '../kit/elements';
import { Pt, VectorAsset, boxOf, transformPath } from './format';

/**
 * S12 prepared artwork (2026-12-01): placing a vector asset in a scene. Each traced tone becomes a
 * part in the `shaded` material, in a role's colours (lit, base or shade), with no outline and the
 * parts meeting edge to edge, so prepared artwork follows the theme, light and dark, and forced
 * colours like every other shape. Placed by an anchor, scaled to a height, facing as drawn or
 * mirrored; drawn open, only its silhouette, in the tentative dash.
 */

/** How an asset is placed: its `anchor` at `at`, its drawn figure `height` units tall, facing as drawn or mirrored. */
function placement(asset: VectorAsset, at: Pt, anchor: string, height: number, mirror: boolean) {
  const a = asset.anchors[anchor];
  if (!a) throw new Error(`asset '${asset.id}' has no anchor '${anchor}'`);
  // `height` is the drawn figure's, not the canvas it was drawn on.
  const box = boxOf(asset);
  const s = height / Math.max(1, box.y1 - box.y0);
  const sx = mirror ? -s : s;
  return { s, sx, ox: at[0] - sx * a[0], oy: at[1] - s * a[1] };
}

/**
 * A vector asset placed in a scene: its `anchor` at `at`, `height` units tall, facing as drawn or
 * mirrored, each tone a part in `role`'s colours in the `shaded` material. `open`: only its
 * silhouette, a fine dashed line in `role`'s colours, for something not yet known (an asset
 * without a silhouette can't be drawn open, and says so).
 */
export function placeAsset(
  asset: VectorAsset,
  id: string,
  at: Pt,
  anchor: string,
  height: number,
  role: StyleRef['role'],
  cites: readonly string[],
  why: string,
  mirror = false,
  open = false,
): SceneElement[] {
  const { s, sx, ox, oy } = placement(asset, at, anchor, height, mirror);
  if (open) {
    if (!asset.outline) throw new Error(`asset '${asset.id}' has no silhouette to draw open`);
    return [path(`${id}-outline`, transformPath(asset.outline, s, sx, ox, oy), { role, line: 'fine', dash: 'tentative' }, cites, why)];
  }
  return asset.parts.map((p, k) => path(`${id}-${k}`, transformPath(p.d, s, sx, ox, oy), { role, material: 'shaded', facing: p.tone }, cites, why));
}

/** Where one of an asset's anchors lands in the scene, placed as `placeAsset` places it. */
export function anchorAt(asset: VectorAsset, name: string, at: Pt, anchor: string, height: number, mirror = false): Pt | undefined {
  const p = asset.anchors[name];
  if (!p) return undefined;
  const { s, sx, ox, oy } = placement(asset, at, anchor, height, mirror);
  return [ox + sx * p[0], oy + s * p[1]];
}
