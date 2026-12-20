import type { Composed, Statement } from '../../../shared/visual';
import { InPlacePhase, InPlaceView, composeInPlace, notDrawn } from '../../../scenes/in-place';
import type { Meaning } from '../../../scenes/meaning';
import { drawnOnly } from '../../../scenes/objects';
import { withPictures } from '../../../scenes/pictures';
import { MEANINGS } from '../stage/semantic/meanings';
import { CLOCK } from './clock';
import { HELD_OUT } from './held-out';
import { ICON_SOURCE } from './icons/icons';
import { SINK } from './sink';
import { BICYCLE, ICE } from './written';

/**
 * Engine Stage 2 (2026-12-10), Lab only: situations from outside psychology, drawn by the composer CS3's
 * picture comes from (`scenes/in-place.ts`), from their meaning alone. The release scenario is the
 * stage's own, unchanged. Since the icon trial, things are also drawn with icons (icons/).
 */
export const SITUATIONS: readonly { id: string; name: string; meaning: Meaning }[] = [
  { id: 'release', name: 'Project planning · The release slipped by a week.', meaning: MEANINGS.find((m) => m.id === 'meaning.release')! },
  { id: 'clock', name: CLOCK.name, meaning: CLOCK },
  { id: 'bicycle', name: BICYCLE.name, meaning: BICYCLE },
  { id: 'ice', name: ICE.name, meaning: ICE },
  { id: 'sink', name: SINK.name, meaning: SINK },
  { id: 'plant', name: 'Gardening · The plant on the windowsill has drooped.', meaning: HELD_OUT },
];

export const PHASES: readonly { id: InPlacePhase; name: string }[] = [
  { id: 'event', name: 'What happened' },
  { id: 'explore', name: 'Explore' },
  { id: 'step', name: 'Next step' },
  { id: 'close', name: 'Close' },
];

/** The explanations, in the meaning's order. */
export const explanations = (m: Meaning): string[] => Object.keys(m.readings);

/** The picture for a phase and the explanation looked at; with drawn figures only, as CS3's is. */
export function picture(m: Meaning, phase: InPlacePhase, look: string | null): Composed {
  const shown = explanations(m);
  const focus = phase === 'explore' && look && shown.includes(look) ? look : null;
  const view: InPlaceView = { phase, shown, focus };
  const alt = `What happened: ${m.words['observed']} ${focus ? `Around it, one possible explanation: “${m.words[focus]}”.` : 'Around it, a dashed region, closed.'}`;
  return drawnOnly(() => withPictures(ICON_SOURCE, () => composeInPlace(m, view, alt)));
}

/** What the pictures don't show, in plain words: where it is said, and what. */
export function gaps(m: Meaning): { where: string; what: string }[] {
  return withPictures(ICON_SOURCE, () => notDrawn(m)).map(({ where, statement }) => ({ where: where === 'event' ? m.words['observed'] : m.words[where], what: said(statement, m) }));
}

function said(s: Statement, m: Meaning): string {
  const args = Object.entries(s.say).filter(([k]) => k !== 'p').map(([k, v]) => `${k}: ${m.words[`el.${v}`] ?? v}`);
  return `${s.say.p} (${args.join(', ')})`;
}
