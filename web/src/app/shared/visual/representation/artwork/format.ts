/**
 * S12 prepared artwork (2026-12-01, adopted from the Visual Lab; docs/visual-stage-art.md): the
 * pure half. The format of a vector asset, the tracer's palette and settings, the conversion from
 * its output, the anchors found in a picture, and moving and scaling path data. No imports, so the
 * authoring tools (web/tools/visual-generate) use it as well as the engine (place.ts places an asset
 * in a scene). Reached through the entry point as the `artwork` namespace.
 */
export type Pt = [number, number];

export type Tone = 'lit' | 'base' | 'shade';

export interface VectorAsset {
  /** Lower-case words joined by dots or hyphens, as the asset manifest's ids. */
  id: string;
  version: number;
  /** The traced picture's own size, in its units. */
  width: number;
  height: number;
  /** Named points in its own units: where it stands (`foot`), where it holds something (`hand`). */
  anchors: Readonly<Record<string, Pt>>;
  /** Its tones, lightest drawn first. */
  parts: readonly { tone: Tone; d: string }[];
  /** Its silhouette as one shape (everything that isn't the ground): drawn alone, dashed, for someone or something not yet known. */
  outline?: string;
  /** Where it came from, as the asset manifest records it. */
  origin:
    | { kind: 'authored'; author: string }
    | { kind: 'generated'; provider: string; model: string; brief: Readonly<Record<string, string>>; seed: string; reference?: { path: string; sha256: string } }
    /** Made from another asset, offline, by a stated change (a part removed): reviewed like any other. */
    | { kind: 'derived'; from: string; how: string };
  /** The terms it may be used under (the asset manifest calls it its licence). */
  rights: string;
  /** A draft shows in the Lab only; approved after a person has reviewed it. */
  status: 'draft' | 'approved';
  /** Who approved it and when, once approved. */
  review?: { by: string; on: string; note?: string };
}

// ---------- From the tracer's output ----------

/** The tracer's output (imagetracerjs `imagedataToTracedata`), as plain data. */
export interface TraceData {
  width: number;
  height: number;
  palette: readonly { r: number; g: number; b: number; a: number }[];
  layers: readonly (readonly TracePath[])[];
}
interface TracePath {
  segments: readonly { type: string; x1: number; y1: number; x2: number; y2: number; x3?: number; y3?: number }[];
  holechildren: readonly number[];
  isholepath: boolean;
}

/**
 * The greys a picture is asked for (darkest first, then the plain ground it was drawn on). A generated
 * picture's greys fall between them (a hoodie halfway between mid and light came out speckled, pixel
 * by pixel, in the pilot), so its own greys are found first and mapped to these as wholes (toneTable).
 */
export const TRACE_PALETTE = [
  { r: 48, g: 48, b: 48, a: 255 },
  { r: 128, g: 128, b: 128, a: 255 },
  { r: 200, g: 200, b: 200, a: 255 },
  { r: 255, g: 255, b: 255, a: 255 },
] as const;
const TONES: readonly Tone[] = ['shade', 'base', 'lit'];

/**
 * The tone for one of the picture's own greys, by its lightness: the ground (as light as the white
 * the subject stands on: left out), or the asked grey it is nearest (the lines halfway between).
 */
export function toneOf(c: { r: number; g: number; b: number }): Tone | 'ground' {
  const v = (c.r + c.g + c.b) / 3;
  return v >= 236 ? 'ground' : v < 88 ? 'shade' : v < 164 ? 'base' : 'lit';
}

/**
 * The picture's own greys, mapped to the tones before tracing: a table from each lightness (0–255)
 * to the asked grey of its tone. The greys are found on the lightness histogram, starting from a
 * fixed ramp of eight and moving each to the average of the lightnesses nearest it, eight times over
 * (so the same picture always gives the same table). Each found grey then takes the tone it is
 * nearest (toneOf), as a whole: a region whose grey lies between two asked ones becomes one tone, not
 * speckle, as it did when pixels were sorted one by one.
 */
export function toneTable(px: Pixels): Uint8Array {
  const hist = new Float64Array(256);
  for (let i = 0; i < px.data.length; i += 4) hist[Math.round((px.data[i] + px.data[i + 1] + px.data[i + 2]) / 3)]++;
  let centres = [32, 64, 96, 128, 160, 192, 224, 255];
  const nearest = (v: number) => centres.reduce((best, c, k) => (Math.abs(c - v) < Math.abs(centres[best] - v) ? k : best), 0);
  for (let round = 0; round < 8; round++) {
    const sum = centres.map(() => 0);
    const count = centres.map(() => 0);
    for (let v = 0; v < 256; v++) {
      const k = nearest(v);
      sum[k] += v * hist[v];
      count[k] += hist[v];
    }
    centres = centres.map((c, k) => (count[k] ? sum[k] / count[k] : c));
  }
  // One grey with grain can split in two close greys either side of a tone's line: greys closer than
  // 20 (the asked greys are 72 or more apart) are one, at their weighted average.
  const weight = (c: number) => {
    let n = 0;
    for (let v = 0; v < 256; v++) if (nearest(v) === centres.indexOf(c)) n += hist[v];
    return n;
  };
  let merged = centres.map((c) => ({ c, n: weight(c) })).filter((g) => g.n > 0).sort((a, b) => a.c - b.c);
  for (let k = 0; k + 1 < merged.length; ) {
    const [a, b] = [merged[k], merged[k + 1]];
    if (b.c - a.c < 20) merged = [...merged.slice(0, k), { c: (a.c * a.n + b.c * b.n) / (a.n + b.n), n: a.n + b.n }, ...merged.slice(k + 2)];
    else k++;
  }
  centres = merged.map((g) => g.c);
  // Each grey's tone by its lightness; but a picture drawn lighter or darker than asked (the pilot's
  // holding figure: greys 90, 128, 151, 211, so nothing in the shade) keeps its own dark, mid and
  // light: its darkest grey is the shade when none is, its lightest the lit when none is. Only greys
  // that are a fair part of the subject (2% or more) count, not the soft edges against the ground.
  const tones = merged.map((g) => toneOf({ r: g.c, g: g.c, b: g.c }));
  const ink = merged.reduce((s, g, k) => (tones[k] === 'ground' ? s : s + g.n), 0);
  const main = merged.map((g, k) => k).filter((k) => tones[k] !== 'ground' && merged[k].n >= ink * 0.02);
  if (main.length >= 3) {
    if (!main.some((k) => tones[k] === 'shade')) tones[main[0]] = 'shade';
    if (!main.some((k) => tones[k] === 'lit')) tones[main[main.length - 1]] = 'lit';
  }
  const grey: Record<Tone | 'ground', number> = { shade: TRACE_PALETTE[0].r, base: TRACE_PALETTE[1].r, lit: TRACE_PALETTE[2].r, ground: TRACE_PALETTE[3].r };
  const table = new Uint8Array(256);
  for (let v = 0; v < 256; v++) table[v] = grey[tones[nearest(v)]];
  return table;
}

/**
 * The tracer's settings, for a picture already mapped to the tones (toneTable): the fixed palette,
 * smooth curves, a light blur first (so a picture's grain is not traced as specks), specks dropped,
 * two decimals.
 */
export const TRACE_OPTIONS = {
  pal: TRACE_PALETTE.map((c) => ({ ...c })),
  colorsampling: 0,
  numberofcolors: TRACE_PALETTE.length,
  colorquantcycles: 1,
  mincolorratio: 0,
  pathomit: 16,
  ltres: 1,
  qtres: 1,
  roundcoords: 2,
  blurradius: 2,
  blurdelta: 64,
  linefilter: true,
  layering: 0,
} as const;

const n = (v: number) => Math.round(v * 100) / 100;

/** One traced shape as path data, with its holes drawn the other way round (so they stay holes). */
function pathData(layer: readonly TracePath[], p: TracePath): string {
  const s = p.segments;
  let d = `M${n(s[0].x1)} ${n(s[0].y1)}`;
  for (const g of s) d += g.x3 !== undefined ? `Q${n(g.x2)} ${n(g.y2)} ${n(g.x3)} ${n(g.y3!)}` : `L${n(g.x2)} ${n(g.y2)}`;
  d += 'Z';
  for (const h of p.holechildren) {
    const hs = layer[h].segments;
    const last = hs[hs.length - 1];
    d += `M${n(last.x3 ?? last.x2)} ${n(last.y3 ?? last.y2)}`;
    for (let k = hs.length - 1; k >= 0; k--) {
      const g = hs[k];
      d += g.x3 !== undefined ? `Q${n(g.x2)} ${n(g.y2)} ${n(g.x1)} ${n(g.y1)}` : `L${n(g.x1)} ${n(g.y1)}`;
    }
    d += 'Z';
  }
  return d;
}

/**
 * A traced picture as a vector asset: one part per tone that has any shape, lightest first. Each of
 * the tracer's colours goes to its tone (toneOf); two greys with the same tone make one part.
 */
export function fromTrace(t: TraceData, meta: Omit<VectorAsset, 'width' | 'height' | 'parts'>): VectorAsset {
  const parts = TONES.map((tone) => ({
    tone,
    d: t.layers
      .map((layer, k) => (t.palette[k] && toneOf(t.palette[k]) === tone ? layer.filter((p) => !p.isholepath && p.segments.length).map((p) => pathData(layer, p)).join('') : ''))
      .join(''),
  }))
    .filter((p) => p.d)
    .reverse();
  return { ...meta, width: t.width, height: t.height, parts };
}

/** Absolute path data moved and scaled: x' = ox + sx·x, y' = oy + s·y (M, L, Q, C and Z, as the tracer writes). */
export function transformPath(d: string, s: number, sx: number, ox: number, oy: number): string {
  const tokens = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let out = '';
  let even = true;
  for (const t of tokens) {
    if (/[MLQCZ]/i.test(t)) {
      out += t.toUpperCase();
      even = true;
      continue;
    }
    const v = Number(t);
    out += `${out.endsWith('M') || out.endsWith('L') || out.endsWith('Q') || out.endsWith('C') ? '' : ' '}${n(even ? ox + sx * v : oy + s * v)}`;
    even = !even;
  }
  return out;
}

/** The drawn figure's bounds in the asset's own units (every coordinate of every part), not its canvas. */
export function boxOf(asset: Pick<VectorAsset, 'parts' | 'width' | 'height'>): { x0: number; y0: number; x1: number; y1: number } {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of asset.parts) {
    const nums = (p.d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    for (let k = 0; k + 1 < nums.length; k += 2) {
      [x0, x1] = [Math.min(x0, nums[k]), Math.max(x1, nums[k])];
      [y0, y1] = [Math.min(y0, nums[k + 1]), Math.max(y1, nums[k + 1])];
    }
  }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: asset.width, y1: asset.height };
}

// ---------- The silhouette ----------

/** The tracer's settings for the silhouette: the picture made black on white first, so one shape. */
export const OUTLINE_OPTIONS = {
  pal: [
    { r: 0, g: 0, b: 0, a: 255 },
    { r: 255, g: 255, b: 255, a: 255 },
  ],
  colorsampling: 0,
  numberofcolors: 2,
  colorquantcycles: 1,
  mincolorratio: 0,
  pathomit: 64,
  ltres: 1,
  qtres: 1,
  roundcoords: 2,
  blurradius: 0,
  linefilter: true,
  layering: 0,
} as const;

/** The silhouette's path data, from a trace made with OUTLINE_OPTIONS (its black layer, holes kept). */
export function outlineFromTrace(t: TraceData): string {
  const layer = t.layers[0] ?? [];
  return layer.filter((p) => !p.isholepath && p.segments.length).map((p) => pathData(layer, p)).join('');
}

// ---------- Anchors found in the picture ----------

/** A picture's pixels, RGBA row by row (canvas ImageData). */
export interface Pixels {
  width: number;
  height: number;
  data: ArrayLike<number>;
}

/** Whether a pixel is part of the subject, not the white ground (the same line the foot has always used). */
const ink = (px: Pixels, i: number) => px.data[i] + px.data[i + 1] + px.data[i + 2] < 3 * 236;

/** The subject's box: everything that isn't the white ground. */
export function inkBox(px: Pixels): { x0: number; y0: number; x1: number; y1: number } | undefined {
  let [x0, y0, x1, y1] = [px.width, px.height, -1, -1];
  for (let y = 0; y < px.height; y++)
    for (let x = 0; x < px.width; x++)
      if (ink(px, (y * px.width + x) * 4)) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  return x1 < 0 ? undefined : { x0, y0, x1, y1 };
}

/** Where it stands: the bottom centre of the subject. */
export function footOf(px: Pixels): Pt | undefined {
  const b = inkBox(px);
  return b && [(b.x0 + b.x1) / 2, b.y1];
}

/**
 * How far forward it reaches: the frontmost point of the subject (facing right) in the upper half of
 * its height, where a raised hand is; the middle of that column's ink there.
 */
export function reachOf(px: Pixels): Pt | undefined {
  const b = inkBox(px);
  if (!b) return undefined;
  const mid = b.y0 + (b.y1 - b.y0) / 2;
  let best = -1;
  for (let y = b.y0; y <= mid; y++)
    for (let x = b.x1; x > best; x--)
      if (ink(px, (y * px.width + x) * 4)) {
        best = x;
        break;
      }
  if (best < 0) return undefined;
  const ys: number[] = [];
  for (let y = b.y0; y <= mid; y++) if (ink(px, (y * px.width + best) * 4)) ys.push(y);
  return [best, ys.reduce((s, y) => s + y, 0) / ys.length];
}

/**
 * A screen: the box of the largest connected region in the light tone (a near-neutral light grey,
 * not the white ground), when it is a fair part of the subject (a tenth of its box or more).
 * Its corners are the `screen-tl` and `screen-br` anchors.
 */
export function screenOf(px: Pixels): { tl: Pt; br: Pt } | undefined {
  const b = inkBox(px);
  if (!b) return undefined;
  const light = (i: number) => {
    const [r, g, bl] = [px.data[i], px.data[i + 1], px.data[i + 2]];
    return Math.min(r, g, bl) >= 160 && Math.max(r, g, bl) <= 236 && Math.max(r, g, bl) - Math.min(r, g, bl) <= 24;
  };
  const seen = new Uint8Array(px.width * px.height);
  let best: { n: number; x0: number; y0: number; x1: number; y1: number } | undefined;
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      const k = y * px.width + x;
      if (seen[k] || !light(k * 4)) continue;
      const region = { n: 0, x0: x, y0: y, x1: x, y1: y };
      const stack = [k];
      seen[k] = 1;
      while (stack.length) {
        const c = stack.pop()!;
        const [cx, cy] = [c % px.width, Math.floor(c / px.width)];
        region.n++;
        [region.x0, region.y0, region.x1, region.y1] = [Math.min(region.x0, cx), Math.min(region.y0, cy), Math.max(region.x1, cx), Math.max(region.y1, cy)];
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (nx < b.x0 || nx > b.x1 || ny < b.y0 || ny > b.y1) continue;
          const nk = ny * px.width + nx;
          if (!seen[nk] && light(nk * 4)) {
            seen[nk] = 1;
            stack.push(nk);
          }
        }
      }
      if (!best || region.n > best.n) best = region;
    }
  const area = (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1);
  return best && best.n >= area / 10 ? { tl: [best.x0, best.y0], br: [best.x1, best.y1] } : undefined;
}
