/**
 * Engine reuse, the open icon-set trial (2026-12-10), Lab only: takes the icons the Lab's situations
 * need out of an unpacked @mdi/svg package and writes them as points the engine can place and move.
 *
 *   node tools/lab-icons/make-icons.mjs <unpacked package folder>
 *
 * words.json says which: a look's word, and the icon chosen for it by eye where the name alone doesn't
 * settle it (null = no icon for it). A word with no choice takes the icon of that name, or else the only icon with that name as
 * an alias; more than one is listed, for a choice. "name, flat" is one drawn as seen from above: laid
 * down. The package is not a dependency of the app: only what
 * is written here is. Brand logos are refused.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pkg = process.argv[2];
if (!pkg) throw new Error('Which folder is the unpacked package in?');
const OUT = join(import.meta.dirname, '../../src/app/pages/lab/reuse/icons');
const words = JSON.parse(readFileSync(join(OUT, 'words.json'), 'utf8'));
const meta = JSON.parse(readFileSync(join(pkg, 'meta.json'), 'utf8')).filter((m) => !m.deprecated && !m.tags.includes('Brand / Logo'));
const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
const VARIANT = /-(outline|off|alert|check|plus|minus|remove|cancel|edit|cog|lock|clock|variant|box|circle)(-|$)/;

function choose(word, chosen) {
  if (chosen === null) return null;
  if (chosen) return meta.find((m) => m.name === chosen) ?? fail(`${word}: no icon '${chosen}'`);
  const exact = meta.find((m) => m.name === word);
  if (exact) return exact;
  const alias = meta.filter((m) => m.aliases.includes(word) && !VARIANT.test(m.name));
  if (alias.length === 1) return alias[0];
  console.log(`${word}: ${alias.length ? `choose one of ${alias.map((m) => m.name).join(', ')}` : 'nothing by that name'}`);
  return null;
}
const fail = (m) => {
  throw new Error(m);
};

/** Path data as absolute moves, lines, curves and closes. */
function absolute(d) {
  const tokens = d.match(/[a-z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/gi);
  const out = [];
  let [x, y, sx, sy, i] = [0, 0, 0, 0, 0];
  let [cmd, last, cx, cy] = ['', '', 0, 0];
  // An arc's two flags may be written with no space between: read one digit at a time.
  const num = () => Number(tokens[i++]);
  const flag = () => {
    const t = tokens[i];
    if (t.length > 1) {
      tokens[i] = t.slice(1);
      return Number(t[0]);
    }
    i++;
    return Number(t);
  };
  const curve = (...p) => {
    out.push(['C', ...p]);
    [cx, cy, x, y] = p.slice(2);
  };
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
    const C = cmd.toUpperCase();
    const [ox, oy] = cmd === C ? [0, 0] : [x, y];
    if (C === 'Z') {
      out.push(['Z']);
      [x, y] = [sx, sy];
    } else if (C === 'M' || C === 'L') {
      [x, y] = [ox + num(), oy + num()];
      out.push([C, x, y]);
      if (C === 'M') {
        [sx, sy] = [x, y];
        cmd = cmd === 'M' ? 'L' : 'l';
      }
    } else if (C === 'H' || C === 'V') {
      if (C === 'H') x = ox + num();
      else y = oy + num();
      out.push(['L', x, y]);
    } else if (C === 'C') curve(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (C === 'S') {
      const [rx, ry] = /[cs]/i.test(last) ? [2 * x - cx, 2 * y - cy] : [x, y];
      curve(rx, ry, ox + num(), oy + num(), ox + num(), oy + num());
    } else if (C === 'Q' || C === 'T') {
      const [qx, qy] = C === 'Q' ? [ox + num(), oy + num()] : /[qt]/i.test(last) ? [2 * x - cx, 2 * y - cy] : [x, y];
      const [ex, ey] = [ox + num(), oy + num()];
      out.push(['C', x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey]);
      [x, y, cx, cy] = [ex, ey, qx, qy];
    } else if (C === 'A') {
      const [rx, ry, rot, large, sweep] = [num(), num(), num(), flag(), flag()];
      const [ex, ey] = [ox + num(), oy + num()];
      for (const c of arc(x, y, rx, ry, rot, large, sweep, ex, ey)) out.push(['C', ...c]);
      [x, y] = [ex, ey];
    } else fail(`a path command '${cmd}'`);
    last = C;
  }
  // A shape left open is filled as if closed, so it is closed here.
  return out.flatMap((c, k) => (k && c[0] === 'M' && out[k - 1][0] !== 'Z' ? [['Z'], c] : [c])).concat(out.at(-1)[0] === 'Z' ? [] : [['Z']]);
}

/** An arc as curves, a quarter turn or less each (SVG 1.1, F.6). */
function arc(x1, y1, rx, ry, rot, large, sweep, x2, y2) {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
  const [c, s] = [Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)];
  const [dx, dy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const [px, py] = [c * dx + s * dy, -s * dx + c * dy];
  const grow = Math.sqrt(Math.max(1, (px / rx) ** 2 + (py / ry) ** 2));
  [rx, ry] = [Math.abs(rx) * grow, Math.abs(ry) * grow];
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px) / (rx * rx * py * py + ry * ry * px * px)));
  const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx];
  const [mx, my] = [c * qx - s * qy + (x1 + x2) / 2, s * qx + c * qy + (y1 + y2) / 2];
  const a0 = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let turn = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - a0;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9) || 1;
  const t = (4 / 3) * Math.tan(turn / n / 4);
  const P = (u, v) => [mx + c * rx * u - s * ry * v, my + s * rx * u + c * ry * v];
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [a0 + (turn * i) / n, a0 + (turn * (i + 1)) / n];
    return [...P(Math.cos(a) - t * Math.sin(a), Math.sin(a) + t * Math.cos(a)), ...P(Math.cos(b) + t * Math.sin(b), Math.sin(b) - t * Math.cos(b)), ...P(Math.cos(b), Math.sin(b))];
  });
}

/** How far it reaches, along its curves. */
function reach(cmds) {
  const pts = [];
  let at = [0, 0];
  for (const [c, ...v] of cmds) {
    if (c === 'C') for (let t = 0; t <= 1; t += 1 / 16) pts.push([0, 1].map((k) => (1 - t) ** 3 * at[k] + 3 * (1 - t) ** 2 * t * v[k] + 3 * (1 - t) * t * t * v[2 + k] + t ** 3 * v[4 + k]));
    else if (c !== 'Z') pts.push(v);
    if (c !== 'Z') at = v.slice(-2);
  }
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

const icons = {};
for (const [word, chosen] of Object.entries(words)) {
  const [name, flat] = chosen === null ? [null] : chosen.split(', ');
  const m = choose(word, name);
  const down = flat === 'flat' ? 0.34 : 1;
  if (!m) continue;
  const svg = readFileSync(join(pkg, 'svg', `${m.name}.svg`), 'utf8');
  const cmds = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].flatMap((p) => absolute(p[1]));
  const { x0, x1, y0, y1 } = reach(cmds);
  const w = x1 - x0;
  const r = (v) => Math.round(v * 1000) / 1000;
  // One unit wide, standing at (0, 0); how wide it was on the icon's own grid says how big to draw it.
  icons[word] = { icon: m.name, author: m.author, grid: r(w / 24), h: r(((y1 - y0) / w) * down), d: cmds.map(([c, ...v]) => [c, ...v.map((n, k) => r(k % 2 ? ((n - y1) / w) * down : (n - (x0 + x1) / 2) / w))]) };
  console.log(`${word} <- ${m.name} (${m.author}), ${r(w / 24)} of the grid, ${icons[word].h} tall`);
}
const lines = Object.entries(icons).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
writeFileSync(join(OUT, 'icons.json'), `{\n  "source": "Material Design Icons (Pictogrammers), @mdi/svg ${version}",\n  "rights": "Apache-2.0; changed: redrawn as curves, scaled and recoloured",\n  "icons": {\n${lines.join(',\n')}\n  }\n}\n`);
