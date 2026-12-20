import { Provider, inject } from '@angular/core';

import { CS3_SCENE_REQUEST } from '../../../scenes/cs3/facets';
import { situationPicture } from '../../../scenes/cs3/situation';
import { SituationFigure } from '../../../scenes/cs3/situation-figure';
import { NO_VISUAL, VISUAL_SOURCE, Visual, VisualRequest, VisualSource, themeVersion } from '../../../shared/visual';
import { Cs3V6Content, Cs3V6Language, pictureText } from './v6-content';

/**
 * The v6 steps' picture in the Lab: CS3's own scene (`scenes/cs3/situation.ts`), asked with the same closed
 * facets, with its words in the page's language. It names what it drew as the live source does.
 */
export class V6SceneSource implements VisualSource {
  private drawn: string | null = null;

  constructor(private readonly content: () => Cs3V6Content) {}

  get id(): string {
    return this.drawn ?? `scene:${CS3_SCENE_REQUEST}`;
  }

  async resolve({ scene, facets }: VisualRequest): Promise<Visual> {
    const composed = scene === CS3_SCENE_REQUEST ? situationPicture(facets ?? {}, pictureText(this.content(), facets?.['situation'])) : null;
    if (!composed) return NO_VISUAL;
    const { id, version, theme } = composed.scene;
    this.drawn = `scene:${id}@${version};theme:${theme}@${themeVersion(theme)}`;
    return { kind: 'component', component: SituationFigure, inputs: { composed }, alt: composed.text['alt'] ?? '' };
  }
}

/** Binds the v6 picture source, in the v6 steps' `providers`. */
export function provideV6Visuals(): Provider {
  return {
    provide: VISUAL_SOURCE,
    useFactory: () => {
      const language = inject(Cs3V6Language, { optional: true }) ?? new Cs3V6Language();
      return new V6SceneSource(() => language.content());
    },
  };
}
