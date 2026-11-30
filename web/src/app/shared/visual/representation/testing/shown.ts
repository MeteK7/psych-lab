import { elementsOf } from '../../composition/scene';
import type { Representation } from '../contract';
import type { Figure } from '../setting';

/**
 * S12: reading, from a figure's rendered frames, the phases each statement is drawn in (2026-11-30).
 * For checks only: a pattern's temporal report (`shownIn`) is written by the pattern, and this reads
 * what it actually draws, so the two can be compared.
 *
 * The one hand-written input is the depiction map: for each statement, the elements that depict it
 * (not those that only cite it: a participant cites every statement it takes part in). An entry is an
 * element id, or `id@material` when the element depicts it only in that material (a part drawn
 * filled depicts `complete`; drawn as an outline, it is only the part).
 */
export type Depiction = Readonly<Record<string, readonly string[]>>;

/** Where each phase runs in a timeline's `at` (0 to 1): from, to. */
export type Windows = readonly (readonly [number, number])[];

/** Equal steps, one per phase: what a timeline whose steps are its representation's phases uses. */
export function equalWindows(rep: Representation): Windows {
  const n = rep.time.phases.length;
  return rep.time.phases.map((_, k) => [k / n, (k + 1) / n] as const);
}

/** The moments sampled in each phase: eight inside it, and the very end for the last. */
export function samplesOf(windows: Windows): number[][] {
  return windows.map(([a, b], k) => [...Array.from({ length: 8 }, (_, j) => a + ((b - a) * (j + 0.5)) / 8), ...(k === windows.length - 1 ? [1] : [])]);
}

/** What a frame draws, as the depiction map names it: each element's id, and `id@material` when it has one. */
export function drawnKeys(f: Figure, at: number): Set<string> {
  const keys = new Set<string>();
  for (const { element } of elementsOf(f.compose(at).scene)) {
    keys.add(element.id);
    const m = (element as { style?: { material?: string } }).style?.material;
    if (m) keys.add(`${element.id}@${m}`);
  }
  return keys;
}

/** The phases each mapped statement is drawn in, read from the frames. */
export function shownByFrames(f: Figure, rep: Representation, depiction: Depiction, windows: Windows = equalWindows(rep)): Record<string, string[]> {
  if (f.motion.kind !== 'timeline') throw new Error('only a timeline has phases to read');
  if (windows.length !== rep.time.phases.length) throw new Error('one from-to pair per phase');
  const frames = samplesOf(windows).map((ats) => ats.map((at) => drawnKeys(f, at)));
  return Object.fromEntries(
    Object.entries(depiction).map(([id, marks]) => [id, rep.time.phases.filter((_, k) => frames[k].some((keys) => marks.some((m) => keys.has(m))))]),
  );
}

/** A statement's stated phases: its own, or every phase. */
export function statedPhases(rep: Representation, id: string): string[] {
  const s = rep.statements.find((x) => x.id === id);
  if (!s) throw new Error(`no statement '${id}'`);
  return s.phases?.length ? [...s.phases] : [...rep.time.phases];
}

/** For each mapped statement: drawn beyond its phases (excess), and stated but not drawn (under-display). */
export function compared(rep: Representation, drawn: Readonly<Record<string, readonly string[]>>): Record<string, { excess: string[]; under: string[] }> {
  return Object.fromEntries(
    Object.entries(drawn).map(([id, phases]) => {
      const stated = statedPhases(rep, id);
      return [id, { excess: phases.filter((p) => !stated.includes(p)), under: stated.filter((p) => !phases.includes(p)) }];
    }),
  );
}

/**
 * A figure's report checked against its frames. `reported`: the depiction of each statement it should
 * report. `pending`: statements it leaves unreported because their marks may be traces of an earlier
 * event rather than the event still holding (the open `flows` decision), read from the frames all the same.
 */
export interface ReportCheck {
  reported: Depiction;
  pending?: Depiction;
}

export interface ReportReading {
  /** Reported statements whose report differs from what the frames draw. */
  mismatched: { id: string; reported: readonly string[] | undefined; drawn: string[] }[];
  /** Statements reported but not in the depiction map, so not checked. */
  unmapped: string[];
  /** Pending statements the figure reports anyway. */
  decided: string[];
  /** Pending statements drawn beyond their phases: flagged, not decided. */
  traces: Record<string, string[]>;
  /** Statements drawn in fewer phases than stated (under-display): logged, never refused. */
  under: Record<string, string[]>;
}

export function readReport(f: Figure, rep: Representation, check: ReportCheck, windows: Windows = equalWindows(rep)): ReportReading {
  const reported = shownByFrames(f, rep, check.reported, windows);
  const pending = shownByFrames(f, rep, check.pending ?? {}, windows);
  const report = f.shownIn ?? {};
  const gaps = compared(rep, { ...reported, ...pending });
  const nonEmpty = (r: Record<string, string[]>) => Object.fromEntries(Object.entries(r).filter(([, v]) => v.length));
  return {
    mismatched: Object.entries(reported)
      .filter(([id, drawn]) => JSON.stringify(report[id]) !== JSON.stringify(drawn))
      .map(([id, drawn]) => ({ id, reported: report[id], drawn })),
    unmapped: Object.keys(report).filter((id) => !(id in check.reported)),
    decided: Object.keys(pending).filter((id) => id in report),
    traces: nonEmpty(Object.fromEntries(Object.keys(pending).map((id) => [id, gaps[id].excess]))),
    under: nonEmpty(Object.fromEntries(Object.keys(gaps).map((id) => [id, gaps[id].under]))),
  };
}
