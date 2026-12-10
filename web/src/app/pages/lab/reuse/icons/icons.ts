import type { Cmd, Picture, PictureSource } from '../../../../scenes/pictures';
import data from './icons.json';

/**
 * The open icon-set trial (2026-12-10), Lab only: one source of pictures, behind `PictureSource`, so
 * another can take its place. Made by tools/lab-icons; its terms are in README.md.
 */
interface Icon {
  icon: string;
  author: string;
  /** How wide it is on the icons' own grid, and how tall for its width. */
  grid: number;
  h: number;
  d: (string | number)[][];
}
const ICONS = data.icons as unknown as Record<string, Icon | undefined>;

/** How wide an icon filling its grid is drawn. */
const FULL = 104;

export const ICON_SOURCE: PictureSource = (look): Picture | undefined => {
  const icon = Object.hasOwn(ICONS, look) ? ICONS[look] : undefined;
  return icon && { size: FULL * icon.grid, h: icon.h, plain: true, shapes: [{ d: icon.d as unknown as Cmd[], as: 'body' }] };
};
