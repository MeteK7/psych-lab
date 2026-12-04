import { artwork } from '../../../shared/visual';

/**
 * Visual Lab: the prepared-artwork format, adopted into the engine (2026-12-01,
 * shared/visual/representation/artwork). Kept here under its old names so the Lab's stage reads as
 * before; the engine's `artwork` namespace is the source.
 */
export type Pt = artwork.Pt;
export type Tone = artwork.Tone;
export type VectorAsset = artwork.VectorAsset;
export type TraceData = artwork.TraceData;
export type Pixels = artwork.Pixels;
export const { TRACE_PALETTE, TRACE_OPTIONS, OUTLINE_OPTIONS, toneOf, toneTable, fromTrace, transformPath, boxOf, outlineFromTrace, inkBox, footOf, reachOf, screenOf } = artwork;
