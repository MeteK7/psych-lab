import { Composed, Layer, SceneElement, composeScene, kit } from '../../../shared/visual';
import { Box, STYLE, circle, rect } from '../../../scenes/objects';

/**
 * Visual Lab, experimental (2026-11-30): a stage for what was observed and what might explain it.
 * One composition rule, used by every scene that has those two kinds of content:
 *
 * - **What was observed** is drawn on the left, solid, as a recognizable scene. It never changes with
 *   the viewer's selections.
 * - **What might explain it** is drawn on the right, inside a frame marked as possible (the tentative
 *   dash over a translucent wash), with the application's caption and a note under it. Only one
 *   possibility is shown at a time, so possibilities are never merged into one factual scene. Each has
 *   its own scene, as different from the others as it needs to be.
 * - **Moving between possibilities:** the scene shown leaves (fades) and the next one rises into the
 *   frame. A row of equal marks along the frame's foot shows how many there are to look at and which
 *   one is shown; the ring glides to it.
 *
 * A scene describes only its content (`draw`, given its box). The stage places it, names its
 * elements, and gives it its entrance and its exit. Words are content keys. Nothing here names a
 * domain, and it isn't part of the engine's public API until it has shown its use.
 */
export interface StageScene {
  /** Its words, by content key. */
  caption: string;
  /** Draws its content inside `box`. Shapes only: the stage writes the words. */
  draw(box: Box): SceneElement[];
}

export interface StagePossibility extends StageScene {
  id: string;
  /**
   * Its own note under the frame, by content key, when it differs from the stage's: a possibility the
   * AI suggests, not the text or reviewed content, says so while it is shown (2026-12-01).
   */
  note?: string;
}

export interface StageSpec {
  id: string;
  theme: string;
  /** What was observed: its heading and caption keys, and its scene. */
  observed: StageScene & { heading: string };
  possibilities: readonly StagePossibility[];
  /** The note under the possible frame, by content key: that these are possibilities, not information. */
  note: string;
}

export interface StageView {
  /** The possibilities the viewer has in view, in order (the first held from the start). */
  shown: readonly string[];
  /** The one drawn now. */
  focus: string | null;
}

export const STAGE_FRAME = { width: 960, height: 500 } as const;
const LEFT: Box = { x: 24, y: 52, w: 440, h: 380 };
const RIGHT: Box = { x: 496, y: 52, w: 440, h: 380 };
/** Inside the possible frame, below its caption and above its marks. */
const INSIDE: Box = { x: RIGHT.x + 20, y: RIGHT.y + 72, w: RIGHT.w - 40, h: RIGHT.h - 112 };
const OBSERVED: Box = { x: LEFT.x + 10, y: LEFT.y + 10, w: LEFT.w - 20, h: LEFT.h - 20 };

/** A possibility's elements, named for it, rising in together and fading out together. */
function staged(p: StagePossibility): SceneElement[] {
  // Named for it: ids, and the forms a label names (prefixed too), and every label inside names the frame it sits in.
  const els = p.draw(INSIDE).map((e) =>
    e.kind === 'label' ? ({ ...e, id: `${p.id}:${e.id}`, names: [...(e.names ?? []).map((n) => `${p.id}:${n}`), 'possible-frame'] } as SceneElement) : { ...e, id: `${p.id}:${e.id}` },
  );
  const lead = `${p.id}:lead`;
  const ground = rect(lead, INSIDE.x, INSIDE.y + INSIDE.h - 2, INSIDE.w, 2, 1, STYLE.surface, [p.id], 'The ground this possibility stands on, rising in with it.');
  return [
    {
      ...ground,
      enter: { effect: 'rise', why: 'Another possibility is looked at: it rises into the frame, so the change can be followed.' },
      exit: { effect: 'fade', why: 'The possibility looked at before fades: it was a possibility, never what happened.' },
    },
    ...els.map((e) => ({ ...e, enter: { with: lead }, exit: { with: lead } }) as SceneElement),
  ];
}

export function composeStage(spec: StageSpec, view: StageView, words: Readonly<Record<string, string>>, alt: string): Composed {
  const { label, path } = kit;
  const focus = spec.possibilities.find((p) => p.id === view.focus);
  const shown = view.shown.filter((id) => spec.possibilities.some((p) => p.id === id));
  const planes: SceneElement[] = [
    path('possible-frame', kit.roundedRect(RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h, 18), { role: 'subject', material: 'translucent', line: 'fine', dash: 'tentative' }, ['base:possible'], 'The frame of what is possible: what is drawn in it is a possibility, never what happened.', {}, ['concept']),
  ];
  const forms: SceneElement[] = [...spec.observed.draw(OBSERVED), ...(focus ? staged(focus) : [])];
  // One equal mark for each possibility in view; a ring on the one shown.
  const step = 22;
  const x0 = RIGHT.x + RIGHT.w / 2 - ((shown.length - 1) * step) / 2;
  const markY = RIGHT.y + RIGHT.h - 18;
  shown.forEach((id, k) => forms.push(circle(`mark-${id}`, x0 + k * step, markY, 4, STYLE.mark, [id], 'One possibility in view: every one the same.')));
  const at = shown.indexOf(view.focus ?? '');
  if (at >= 0) forms.push({ ...circle('mark-ring', x0 + at * step, markY, 8, STYLE.fine, ['base:possible'], 'Which possibility is shown now.'), moves: { why: 'It follows the possibility being looked at.' } });
  const labels: SceneElement[] = [
    label('observed-heading', spec.observed.heading, [LEFT.x, 32], 'start', ['base:observed'], 'Says this side is what happened.', { tone: 'label' }),
    label('observed-caption', spec.observed.caption, [LEFT.x + LEFT.w / 2, LEFT.y + LEFT.h + 26], 'middle', ['base:observed'], 'Says what happened, in the exercise’s own words.', { width: LEFT.w }),
    label('possible-note', focus?.note ?? spec.note, [RIGHT.x + RIGHT.w / 2, RIGHT.y + RIGHT.h + 26], 'middle', ['base:possible'], 'Says these are possibilities, not information, and who offers the one shown.', { width: RIGHT.w, tone: 'label-soft' }),
    ...(focus
      ? [{ ...label(`${focus.id}:caption`, focus.caption, [RIGHT.x + 22, RIGHT.y + 34], 'start', [focus.id], 'Names the possibility shown.', { width: RIGHT.w - 44, names: ['possible-frame'] }), enter: { with: `${focus.id}:lead` }, exit: { with: `${focus.id}:lead` } } as SceneElement]
      : []),
  ];
  const layers: Layer[] = [
    { id: 'planes', plane: 'mid', elements: planes },
    { id: 'forms', plane: 'subject', elements: forms },
    { id: 'labels', plane: 'annotation', elements: labels },
  ];
  return composeScene({ id: spec.id, version: 1, theme: spec.theme, size: STAGE_FRAME, layers, alt, seed: spec.id }, words);
}
