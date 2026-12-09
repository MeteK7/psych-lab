import { NO_VISUAL, Visual, VisualRequest, themeVersion } from '../../shared/visual';
import { situationPicture } from './situation';
import { CS3_SCENE_REQUEST } from './facets';
import { SituationFigure } from './situation-figure';

/**
 * The part of CS3's visual source that loads on demand (`source.ts`): composes the picture for one
 * request and says exactly what it draws. A request it doesn't know shows nothing.
 */
export function situationVisual({ scene, facets }: VisualRequest): { id: string; visual: Visual } {
  const composed = scene === CS3_SCENE_REQUEST ? situationPicture(facets ?? {}) : null;
  if (!composed) return { id: '', visual: NO_VISUAL };
  const { id, version, theme } = composed.scene;
  return {
    id: `scene:${id}@${version};theme:${theme}@${themeVersion(theme)}`,
    visual: { kind: 'component', component: SituationFigure, inputs: { composed }, alt: composed.text['alt'] ?? '' },
  };
}
