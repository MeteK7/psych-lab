import type { Layer, SceneElement } from '../../composition/scene';
import { Pt, curveThrough } from '../../generation/curves';
import { dotsPath, poissonDisc } from '../../generation/distributions';
import { blob } from '../../generation/forms';
import { fractalNoise } from '../../generation/noise';
import { label, path, r2 } from './elements';

/**
 * S12 kit (2026-11-30, prototypes under review): one fixed observation, and several candidate
 * accounts of it, each of which a viewer may mark as consistent with it. Three ways of drawing what
 * that shows: the observation alone doesn't tell the candidates apart.
 *
 * - **Fit** (`fitLayers`): the observation leaves a gap; every candidate is a piece of exactly that
 *   shape, and each one marked rises into the gap and fills it as fully as any other.
 * - **Overlap** (`overlapLayers`): the observation is a few marks at the centre; each candidate is a
 *   region reaching in from the edge, and each one marked covers the same marks.
 * - **Frames** (`framesLayers`): each candidate marked gets its own frame, and the same observation sits
 *   unchanged inside every one.
 *
 * The rules all three keep: every candidate is drawn the same (size, weight, distance), none is ranked
 * or receded; one held from the start is drawn exactly as the others are; an open candidate (one not
 * yet named) is drawn in the tentative dash; the observation never changes. The words come in as
 * content keys, and the application writes the text alternative. Nothing here names a domain.
 */
export interface Candidate {
  id: string;
  /** Its words, by content key. */
  key: string;
  /** One not yet named: drawn open. */
  open?: boolean;
}

export interface CandidateSet {
  /** What was observed, by content key: the one thing that stays the same. */
  observation: string;
  candidates: readonly Candidate[];
  /** Candidates the viewer marked as consistent with the observation. */
  consistent: readonly string[];
  /** A candidate held from the start: consistent, and drawn as every other. */
  held?: string;
}

/** The design size the three are drawn at (1 unit = 1 CSS px at this width). */
export const CANDIDATE_FRAME = { width: 720, height: 520 } as const;

const W = CANDIDATE_FRAME.width;
const MARK = { why: 'It follows the viewer’s own mark, so the change can be seen.' };

/** Whether a candidate counts as consistent with the observation. */
export function isMarked(s: CandidateSet, id: string): boolean {
  return id === s.held || s.consistent.includes(id);
}

const style = (c: Candidate) => (c.open ? ({ role: 'context', line: 'fine', dash: 'tentative' } as const) : ({ role: 'near', material: 'solid' } as const));
const glide = <E extends SceneElement>(e: E): E => ({ ...e, moves: MARK });

// ---------- Fit ----------

/** The gap's outline, from its left foot to its right, around (0, 0) at the middle of its foot. */
const GAP: readonly Pt[] = ([[-62, 0], [-58, -24], [-40, -48], [-10, -58], [20, -52], [46, -36], [62, 0]] as const).map(([x, y]) => [x * 0.78, y * 0.78] as Pt);
const HALF = 62 * 0.78;
const placed = (o: Pt, pts: readonly Pt[] = GAP, k = 1): Pt[] => pts.map(([x, y]) => [r2(o[0] + x * k), r2(o[1] + y * k)]);
const piece = (o: Pt, k = 1) => `${curveThrough(placed(o, GAP, k))}Z`;

/** The fit's layout: the observation's plane, and one row below it with a place for each candidate. */
const FIT = { x0: 40, x1: W - 40, top: 16, foot: 128, radius: 18, rowFoot: 236 } as const;

/** The size the fit is drawn at: as tall as its row of names needs (four lines at most). */
export const FIT_FRAME = { width: W, height: 330 } as const;

export function fitLayers(s: CandidateSet): Layer[] {
  const { x0, x1, top, foot, radius: r, rowFoot } = FIT;
  const gapAt: Pt = [W / 2, foot];
  const n = Math.max(1, s.candidates.length);
  // Every candidate keeps its own place in the row, centred; its name stays there whether its piece waits or fits.
  const slot = Math.min(132, (x1 - x0) / n);
  const slotX = (k: number) => r2(W / 2 + (k - (n - 1) / 2) * slot);
  // Waiting pieces share one size, smaller when there are many; in the gap, each is the gap's size.
  const waiting = Math.min(1, (slot - 14) / (2 * HALF));
  // The observation: a plane with one gap cut up into it from its lower edge.
  const into = curveThrough([...placed(gapAt)].reverse());
  const plane = `M${x0 + r} ${top}H${x1 - r}Q${x1} ${top} ${x1} ${top + r}V${foot - r}Q${x1} ${foot} ${x1 - r} ${foot}H${r2(gapAt[0] + HALF)}${into.slice(into.indexOf('C'))}H${x0 + r}Q${x0} ${foot} ${x0} ${foot - r}V${top + r}Q${x0} ${top} ${x0 + r} ${top}Z`;
  const below: SceneElement[] = [
    path('observation', plane, { role: 'mid', material: 'tonal' }, ['base:observation'], 'What was observed. The gap in it is what it leaves open.', {}, ['concept']),
  ];
  // The gap's own outline only while nothing fills it: once a piece does, the piece is its outline.
  const filled = s.candidates.some((c) => isMarked(s, c.id));
  const forms: SceneElement[] = filled
    ? []
    : [path('gap', curveThrough(placed(gapAt)), { role: 'context', line: 'fine', dash: 'tentative' }, ['base:observation'], 'What the observation leaves open: drawn open.', {}, ['concept'])];
  const labels: SceneElement[] = [label('observation-label', s.observation, [x0 + 24, top + 30], 'start', ['base:observation'], 'Names what was observed.', { width: x1 - x0 - 48, names: ['observation'] })];
  s.candidates.forEach((c, k) => {
    const on = isMarked(s, c.id);
    const x = slotX(k);
    forms.push(
      glide(path(`piece-${c.id}`, piece(on ? gapAt : [x, rowFoot], on ? 1 : waiting), style(c), [c.id], on ? 'Marked as consistent: it fills the gap exactly, as every other marked piece does.' : 'A candidate, the same shape as every other: none is larger, nearer or set apart.', {}, ['concept', 'feedback'])),
    );
    if (on) {
      // A fine line from the candidate's place up to the gap, converging with every other one that fits.
      const end = r2(W / 2 + Math.max(-HALF + 10, Math.min(HALF - 10, (x - W / 2) * 0.15)));
      forms.push({
        ...path(`link-${c.id}`, `M${x} ${rowFoot - 4}L${end} ${foot + 4}`, { role: 'context', line: 'hair' }, [c.id], 'Runs from the candidate’s place up to the gap it fills.', {}, ['understanding']),
        enter: { effect: 'draw', why: 'Drawn as the piece rises, to say where it went.' },
        exit: { effect: 'undraw', why: 'Taken back when the mark is taken back.' },
      });
    }
    labels.push(label(`label-${c.id}`, c.key, [x, rowFoot + 20], 'middle', [c.id], 'Names the candidate, in its own place.', { width: r2(slot - 10), tone: 'label-soft', names: on ? [`piece-${c.id}`, `link-${c.id}`] : [`piece-${c.id}`] }));
  });
  return [
    { id: 'planes', plane: 'mid', elements: below },
    { id: 'forms', plane: 'subject', elements: forms },
    { id: 'labels', plane: 'annotation', elements: labels },
  ];
}

// ---------- Overlap ----------

/** The observation's marks: a small, seeded, even cluster around `c`. */
function cluster(c: Pt, seed: string): Pt[] {
  return poissonDisc({ x: c[0] - 24, y: c[1] - 24, width: 48, height: 48, spacing: 13, max: 9, round: true }, `${seed}:observation`);
}

/** A region reaching in along direction `a` (radians), its middle `d` units out (wider across than up and down). */
function region(c: Pt, a: number, d: number, seed: string): { d: string; tip: Pt } {
  const [sx, sy] = [1.5, 1];
  const dir: Pt = [Math.cos(a) * sx, Math.sin(a) * sy];
  const len = Math.hypot(dir[0], dir[1]);
  const u: Pt = [dir[0] / len, dir[1] / len];
  const mid: Pt = [c[0] + dir[0] * d, c[1] + dir[1] * d];
  const [ra, rb] = [84, 52];
  const noise = fractalNoise(seed, 2);
  const count = 28;
  const points: Pt[] = Array.from({ length: count }, (_, i) => {
    const t = (i / count) * Math.PI * 2;
    const k = 1 + 0.08 * noise(i / count);
    const along = Math.cos(t) * ra * k;
    const across = Math.sin(t) * rb * k;
    return [r2(mid[0] + u[0] * along - u[1] * across), r2(mid[1] + u[1] * along + u[0] * across)];
  });
  return { d: curveThrough(points, true), // Past the outer end; above an upward one, by the two further lines a label may wrap to.
  tip: [mid[0] + u[0] * (ra + 18), mid[1] + u[1] * (ra + 18) - (u[1] < -0.3 ? 30 : 0)] };
}

export function overlapLayers(s: CandidateSet, seed: string): Layer[] {
  const c: Pt = [W / 2, 270];
  const n = Math.max(1, s.candidates.length);
  const forms: SceneElement[] = [];
  const labels: SceneElement[] = [label('observation-label', s.observation, [W / 2, 22], 'middle', ['base:observation'], 'Names what was observed: the marks at the centre.', { width: W - 80 })];
  s.candidates.forEach((cand, k) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
    const on = isMarked(s, cand.id);
    const r = region(c, a, on ? 36 : 112, `${seed}:${cand.id}`);
    forms.push(
      glide(
        path(`region-${cand.id}`, r.d, cand.open ? { role: 'context', line: 'fine', dash: 'tentative' } : { role: 'context', line: 'fine' }, [cand.id], on ? 'Marked as consistent: it covers the same marks as every other marked one.' : 'A candidate, reaching in from the edge as far as every other: none is larger or nearer.', {}, ['concept', 'feedback']),
      ),
    );
    labels.push(glide(label(`label-${cand.id}`, cand.key, [r2(r.tip[0]), r2(r.tip[1])], 'middle', [cand.id], 'Names the candidate, just past the outer end of its region.', { width: 124, tone: 'label-soft', halo: true, names: [`region-${cand.id}`] })));
  });
  forms.push(path('observation', dotsPath(cluster(c, seed), 4), { role: 'subject', material: 'solid' }, ['base:observation'], 'What was observed: the same marks, whichever candidates cover them.', {}, ['concept']));
  return [
    { id: 'forms', plane: 'subject', elements: forms },
    { id: 'labels', plane: 'annotation', elements: labels },
  ];
}

// ---------- Frames ----------

export function framesLayers(s: CandidateSet, seed: string): Layer[] {
  const [cols, w, h, gap, top] = [3, 216, 196, 12, 62];
  const left = (W - cols * w - (cols - 1) * gap) / 2;
  const marks = cluster([0, 0], seed);
  const planes: SceneElement[] = [];
  const forms: SceneElement[] = [];
  const labels: SceneElement[] = [label('observation-label', s.observation, [W / 2, 30], 'middle', ['base:observation'], 'Names what was observed: what every frame holds.', { width: W - 80 })];
  // Each candidate keeps its own place, so a frame appears where it belongs and nothing else moves.
  s.candidates.slice(0, 6).forEach((cand, k) => {
    if (!isMarked(s, cand.id)) return;
    const x = left + (k % cols) * (w + gap);
    const y = top + Math.floor(k / cols) * (h + gap);
    const centre: Pt = [x + w / 2, y + 78];
    const enter = { effect: 'rise', why: 'A candidate marked as consistent gets its own frame around the same observation.' } as const;
    const leave = { effect: 'fade', why: 'Unmarked, its frame goes; every remaining frame keeps the same observation.' } as const;
    planes.push({
      ...path(`frame-${cand.id}`, blob({ cx: centre[0], cy: centre[1], rx: 92, ry: 62, exponent: 3, wobble: 0.12, octaves: 2 }, `${seed}:${cand.id}`), cand.open ? { role: 'context', line: 'fine', dash: 'tentative' } : { role: 'mid', material: 'tonal' }, [cand.id], 'The candidate’s frame: its own outline, never its own size.', {}, ['concept']),
      enter,
      exit: leave,
    });
    forms.push({
      ...path(`observation-${cand.id}`, dotsPath(placed(centre, marks), 4), { role: 'subject', material: 'solid' }, ['base:observation'], 'The same observation, mark for mark, in every frame.', {}, ['concept']),
      enter: { with: `frame-${cand.id}` },
      exit: { with: `frame-${cand.id}` },
    });
    labels.push({
      ...label(`label-${cand.id}`, cand.key, [r2(centre[0]), r2(y + 160)], 'middle', [cand.id], 'Names the candidate whose frame this is.', { width: w - 16, tone: 'label-soft', names: [`frame-${cand.id}`] }),
      enter: { with: `frame-${cand.id}` },
      exit: { with: `frame-${cand.id}` },
    });
  });
  return [
    { id: 'planes', plane: 'mid', elements: planes },
    { id: 'forms', plane: 'subject', elements: forms },
    { id: 'labels', plane: 'annotation', elements: labels },
  ];
}
