import { Provider, inject } from '@angular/core';

import { SCENE_SOURCE_OVERRIDE, VISUAL_SOURCE, Visual, VisualRequest, VisualSource } from '../../shared/visual';
import { CS3_SCENE_REQUEST } from './facets';

/**
 * CS3's visual source (Tier 1, `docs/visual-system.md` §7): answers CS3's requests with its in-place
 * picture. The scene and the renderer load on the first request, in their own chunk, so CS3 carries
 * only this; the slot holds the picture's space meanwhile, and shows nothing if loading fails.
 *
 * Its id says exactly what was drawn, `scene:cs3.situation@<version>;theme:<theme>@<version>`, and CS3
 * records it with each pictured step as its visual source (§9). Until a picture has been drawn, the id
 * names only the scene: then nothing was shown, and the record says no more than that.
 *
 * The chunk starts loading as soon as CS3 opens (R3, 2026-12-08), so by the first picture it is there:
 * the picture is drawn, and its version known, before the person can move on. Nothing waits for it,
 * and a failed load is tried again on the next request.
 */
export class Cs3SceneSource implements VisualSource {
  private drawn: string | null = null;

  constructor() {
    loadPicture().catch(() => undefined);
  }

  get id(): string {
    return this.drawn ?? `scene:${CS3_SCENE_REQUEST}`;
  }

  async resolve(request: VisualRequest): Promise<Visual> {
    const { situationVisual } = await loadPicture();
    const { id, visual } = situationVisual(request);
    if (visual.kind !== 'none') this.drawn = id;
    return visual;
  }
}

let loading: Promise<typeof import('./situation-visual')> | null = null;

/** Whether the picture's chunk is loading or loaded, for tests. */
export const pictureRequested = (): boolean => loading !== null;

/** The picture's chunk, loaded once; a failed load is forgotten, so the next request tries again. */
function loadPicture(): Promise<typeof import('./situation-visual')> {
  return (loading ??= import('./situation-visual').catch((error: unknown) => {
    loading = null;
    throw error;
  }));
}

/** Binds CS3's visual source, in the exercise's `providers`; tests replace it with `SCENE_SOURCE_OVERRIDE`. */
export function provideCs3Visuals(): Provider {
  return { provide: VISUAL_SOURCE, useFactory: () => inject(SCENE_SOURCE_OVERRIDE, { optional: true }) ?? new Cs3SceneSource() };
}
