import type { CsReading, RatingItem, Versioned } from '.';
import v5Json from './cs-not-enough.v5.json';

/**
 * CS3's previous version (content v5), replaced in the app by v7 on 2026-12-15. Kept for the Lab's
 * comparison pages and for CS3's picture scenes, which are built from its situations and readings.
 */
export interface CsNotEnoughV5Content extends Versioned {
  safety: string;
  situation: {
    ask: string;
    own_choice: string;
    own_label: string;
    scenarios: { id: string; text: string; readings: CsReading[] }[];
    /** General readings for a situation the person describes themself. */
    own_readings: CsReading[];
  };
  first: { ask: string; own_choice: string; own_label: string; certainty: RatingItem };
  fit: {
    facts_label: string;
    your_reading: string;
    ask: string;
    hint: string;
    something_else: string;
    own_prompt: string;
    own_label: string;
    add: string;
    done: string;
    note_some: string;
    note_none: string;
    note_something: string;
    note_always: string;
  };
  find: { intro: string; decide: string; ask: string; options: { id: string; label: string; follow?: string }[] };
  after: {
    reading: string;
    checked: string;
    certainty: RatingItem;
    no_direction: string;
    compared: string;
    compared_means: string;
    keep_heading: string;
    keep: string[];
    plan_prompt: string;
    plan_link: string;
  };
  /**
   * The in-place picture in Steps 2–5 (`cs3.situation@1`, v5): the look buttons' words, and the picture's
   * own words. Never the person's: what they typed stays on the page's own buttons.
   */
  scene: {
    look_legend: string;
    look_hint: string;
    /** After the person's first reading on its look button. */
    first_tag: string;
    /** What the picture calls a reading the person wrote. */
    own_caption: string;
    /** Names beside the people in what happened, by element id. */
    names: Record<string, string>;
    /** A feature's own mark, by feature (e.g. a message that may be unclear). */
    marks: Record<string, string>;
    /** The text alternative's parts; `drawn` says what happened as drawn, by situation id. */
    alt: { event: string; closed: string; marks: string; looked: string; step: string; leave: string; quiet: string; drawn: Record<string, string> };
  };
  next_label: string;
  finish_label: string;
}

export const CS_NOT_ENOUGH_V5 = v5Json as CsNotEnoughV5Content;
