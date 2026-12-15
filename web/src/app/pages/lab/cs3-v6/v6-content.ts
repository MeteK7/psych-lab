import { Injectable, computed, signal } from '@angular/core';

import enJson from '../../../../content/cs-not-enough.v6.json';
import trJson from '../../../../content/cs-not-enough.v6.tr.json';
import type { CsReading, RatingItem } from '../../../../content';
import { OPEN_READING, OWN_ADDED, OWN_FIRST } from '../../../scenes/cs3/facets';
import type { PictureText } from '../../../scenes/cs3/situation';
import type { Cs3Step } from './v5-store';

/**
 * CS3 v6 (docs/cs3-v6-plan.md): the content of the improved five steps, in English and Turkish. Lab only,
 * beside v5; the live exercise is v7, and the live app has no Turkish (internationalisation is later and
 * separate). The Turkish is a first version for you to read, not a checked translation.
 */
export interface Cs3V6Content {
  id: string;
  version: string;
  language: 'en' | 'tr';
  title: string;
  steps: Record<Cs3Step, string>;
  safety: string;
  situation: {
    ask: string;
    own_choice: string;
    own_label: string;
    scenarios: { id: string; text: string; readings: CsReading[] }[];
    own_readings: CsReading[];
  };
  first: { ask: string; own_choice: string; own_label: string; certainty: RatingItem };
  fit: {
    facts_label: string;
    yours_label: string;
    ask: string;
    something_else: string;
    own_label: string;
    add: string;
    fits_some: string;
    fits_none: string;
    note_always: string;
  };
  find: { ask: string; options: { id: string; label: string; follow?: string }[] };
  after: {
    reading: string;
    certainty: RatingItem;
    before_now: string;
    line_label: string;
    before: string;
    now: string;
    sentence: string;
    take_label: string;
    take: string;
    plan_prompt: string;
    plan_link: string;
  };
  scene: {
    own_caption: string;
    names: Record<string, string>;
    marks: Record<string, string>;
    alt: NonNullable<PictureText['alt']> & { thoughts: string };
  };
  why: { label: string; text: string; moved: string[] };
  next_label: string;
  finish_label: string;
}

export const CS3_V6: Readonly<Record<'en' | 'tr', Cs3V6Content>> = { en: enJson as Cs3V6Content, tr: trJson as Cs3V6Content };

/** The Lab page's language, read by the v6 steps and their picture. English where no page provides it. */
@Injectable()
export class Cs3V6Language {
  readonly lang = signal<'en' | 'tr'>('en');
  readonly content = computed(() => CS3_V6[this.lang()]);
}

/**
 * The picture's words for one situation, in the content's language: what happened, the readings, the
 * names beside the people and the text alternative. The person's own readings are named by the caption only.
 */
export function pictureText(c: Cs3V6Content, situation: string | undefined): PictureText {
  const scenario = c.situation.scenarios.find((s) => s.id === situation);
  if (!scenario) return {};
  return {
    words: {
      heading: c.fit.facts_label,
      observed: scenario.text,
      note: c.fit.note_always,
      [OPEN_READING]: c.fit.something_else,
      [OWN_FIRST]: c.scene.own_caption,
      [OWN_ADDED]: c.scene.own_caption,
      ...Object.fromEntries(scenario.readings.map((r) => [r.id, r.text])),
      ...Object.fromEntries(Object.entries(c.scene.names).map(([id, name]) => [`el.${id}`, name])),
      ...Object.fromEntries(Object.entries(c.scene.marks).map(([id, mark]) => [`mark.${id}`, mark])),
      'alt.event': c.scene.alt.drawn[scenario.id] ?? '',
    },
    alt: c.scene.alt,
    find: c.find.options,
  };
}
