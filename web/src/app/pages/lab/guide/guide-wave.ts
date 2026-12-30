/**
 * A Conversation Guide (Lab only): the picture behind the conversation. Three sheer layers of strands, and 650
 * particles that drift around them. The sound of the voice shapes the layers, the same for the person's and the
 * Guide's: from left to right the strands answer the deep to the sharp parts of the sound, rise and sink with
 * them, and open with stronger speech. They glide, and never tighten or tremble. In silence they settle and flow slowly.
 */
import type { Sounding } from './guide-hearing';
import { BANDS } from './guide-hearing';

export type Mood = 'start' | 'listening' | 'writing' | 'sending' | 'waiting' | 'speaking' | 'rest';

/** Height, speed, whether it answers a voice (1 or 0), width, light, and whether a light travels along it. */
type Look = readonly [height: number, speed: number, voice: number, width: number, light: number, travelling: number];
export const LOOKS: Record<Mood, Look> = {
  start: [50, 0.14, 0, 60, 0.88, 0],
  listening: [38, 0.09, 1, 50, 0.88, 0],
  // The person may still be talking.
  writing: [38, 0.09, 1, 50, 0.88, 1],
  sending: [34, 0.14, 0, 42, 0.95, 0],
  waiting: [34, 0.05, 0, 44, 0.8, 0],
  speaking: [38, 0.09, 1, 50, 0.88, 0],
  // The microphone is off, or the person is writing: lower and dimmer than any turn in a spoken conversation.
  rest: [30, 0.05, 0, 40, 0.6, 0],
};

/** Where the wave is on the page, in CSS pixels. `middle` and `column` are the words' column, which particles keep clear of. */
export interface Place {
  width: number;
  height: number;
  y: number;
  scale: number;
  middle: number;
  column: number;
}

export const PARTICLES = 650;
/** The strongest speech adds this much light. */
const STRONG = 0.1;
/** Three layers of 14 strands with 221 points each, evenly spread. The painter draws its own strands on these surfaces. */
export const [LAYERS, DEPTH, POINTS] = [3, 14, 221];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
/** Uneven and never repeating, from -1 to 1: how the layers lie by themselves. */
const hash = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const between = (a: number, b: number, t: number) => a + (b - a) * t;
  const [a, b] = [ease(x - i), ease(y - j)];
  return between(between(hash(i, j), hash(i + 1, j), a), between(hash(i, j + 1), hash(i + 1, j + 1), a), b);
};
/** The layers stay open towards both sides of the screen, and never close to a point. */
const OPEN = Float32Array.from({ length: POINTS }, (_, i) => 0.62 + 0.38 * Math.sin((Math.PI * i) / (POINTS - 1)));

/** A piece of sound along the layers: the broad shape, a closer one, and how far it opens them. */
interface Trace {
  broad: Float32Array;
  near: Float32Array;
  open: Float32Array;
  lift: number;
}
const row = () => new Float32Array(POINTS);

/** The bands of a sound as one smooth line along the strands. */
function lineOf(shape: Float32Array, wide: number): Float32Array {
  const reach = Math.ceil(wide * 2.6);
  const soft = shape.map((_, k) => {
    let [sum, weight] = [0, 0];
    for (let j = Math.max(0, k - reach); j <= Math.min(BANDS - 1, k + reach); j++) {
      const w = Math.exp(-((j - k) ** 2) / (2 * wide * wide));
      sum += shape[j] * w;
      weight += w;
    }
    return sum / weight;
  });
  return row().map((_, i) => {
    const at = clamp((i / (POINTS - 1)) * 1.04 - 0.02) * (BANDS - 1);
    const j = Math.min(BANDS - 2, Math.floor(at));
    const t = at - j;
    const [a, b, c, d] = [soft[Math.max(0, j - 1)], soft[j], soft[j + 1], soft[Math.min(BANDS - 1, j + 2)]];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  });
}
function traceOf(sound: Sounding | null): Trace {
  if (!sound || sound.level <= 0) return { broad: row(), near: row(), open: row(), lift: 0 };
  const strength = sound.level ** 1.15;
  const near = lineOf(sound.shape, 2.2);
  return {
    broad: lineOf(sound.shape, 3.9).map((v) => v * strength),
    near: near.map((v) => v * strength),
    open: near.map((v) => strength * (0.55 + 0.75 * Math.max(0, v + 0.25))),
    lift: sound.pitch * strength,
  };
}

/** Per layer: how far the sound moves it and opens it, how fast its three guides follow, and its share of the sound. */
const ANSWER = [
  { move: 297, open: 87, follow: 1.38 },
  { move: -109, open: 96, follow: 1.71 },
  { move: 261, open: 75, follow: 2.04 },
];
/** A value that glides to where the sound wants it and never swings past. */
interface Glide {
  at: Float32Array;
  speed: Float32Array;
}
const glides = (): Glide[] => Array.from({ length: LAYERS * 3 }, () => ({ at: row(), speed: row() }));

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  heading: number;
  speed: number;
  turn: number;
  phase: number;
  reach: number;
}

/** What moves, without the drawing, so it can be tested. */
export class WaveMotion {
  readonly now: number[] = [...LOOKS.start];
  readonly particles: Particle[] = [];
  /** Per particle: place across, place up or down, how visible, 0, and four numbers that never change. */
  readonly points = new Float32Array(PARTICLES * 8);
  /** Per layer, strand and point: how far from the wave's middle, downwards. */
  readonly strands = new Float32Array(LAYERS * DEPTH * POINTS);
  time = 0;
  /** How strong the speech is over a second or so. */
  speech = 0;
  /** How far from the middle the light reaches: it draws in while there's time to correct. */
  reach = 1.3;

  /** The last pieces of sound, the newest first: deeper strands answer a moment later. */
  private readonly lately: Trace[] = Array.from({ length: 7 }, () => traceOf(null));
  private readonly move = glides();
  private readonly open = glides();
  private last: Sounding | null = null;
  private level = 0;
  private silent = 0;
  private flow = 0;
  private pictures = 0;
  private lying: { middle: Float32Array; width: Float32Array; uneven: Float32Array }[] = [];

  constructor(private readonly random: () => number = Math.random) {
    for (let i = 0; i < PARTICLES; i++) {
      const p: Particle = { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, heading: 0, speed: 6 + 9 * random(), turn: 0.05 + 0.09 * random(), phase: random() * 6.283, reach: random() };
      for (let j = 4; j < 8; j++) this.points[i * 8 + j] = random();
      this.appear(p, i);
      p.age = random() * p.life;
      this.particles.push(p);
    }
    // They have been drifting for a while when the page opens.
    const wide = { width: 1440, height: 0, y: 0, scale: 1, middle: 0.5, column: 0.26 };
    for (let i = 0; i < 500; i++) {
      this.time += 0.05;
      this.drift(0.05, wide);
    }
    this.lie();
    this.shape();
  }

  /** `sound` is how the voice sounds now, or null. `left` is how much of the time to correct is left, or null. */
  step(dt: number, mood: Mood, sound: Sounding | null, left: number | null, place: Place): void {
    this.time += dt;
    const look = LOOKS[mood];
    const ease = 1 - Math.exp(-dt * 1.9);
    for (let i = 0; i < look.length; i++) this.now[i] += (look[i] - this.now[i]) * ease;

    this.hear(look[2] ? sound : null, dt);
    this.speech += (this.level - this.speech) * (1 - Math.exp(-dt * (this.level > this.speech ? 7 : 2)));
    this.flow += (dt * 0.055 * this.now[1]) / LOOKS.listening[1];
    // How the layers lie changes slowly, so not every picture needs it anew.
    if (++this.pictures % 4 === 1) this.lie();
    this.glide(dt);
    this.shape();

    this.reach += ((left === null ? 1.3 : left * 0.75) - this.reach) * (1 - Math.exp(-dt * (left === null ? 2 : 6)));
    this.drift(dt, place);
  }

  /** For reduced motion: the wave as it is in this mood, standing still. */
  settle(mood: Mood): void {
    LOOKS[mood].forEach((v, i) => (this.now[i] = v));
    this.speech = this.level = 0;
    this.lately.fill(traceOf(null));
    for (const g of [...this.move, ...this.open]) (g.at.fill(0), g.speed.fill(0));
    this.lie();
    this.shape();
  }

  private hear(sound: Sounding | null, dt: number): void {
    this.silent = sound ? 0 : this.silent + dt;
    if (sound ? sound === this.last : this.silent < 0.032) return;
    this.last = sound;
    this.silent = 0;
    this.level = sound?.level ?? 0;
    this.lately.unshift(traceOf(sound));
    this.lately.pop();
  }

  /** How the layers lie by themselves: never twice the same, wider and higher in some moods. */
  private lie(): void {
    const t = this.flow;
    const [high, wide] = [this.now[0] / LOOKS.listening[0], this.now[3] / LOOKS.listening[3]];
    this.lying = Array.from({ length: LAYERS }, (_, b) => ({
      middle: row().map((_, i) => high * (24 * noise((i / (POINTS - 1)) * 2.3 + b * 0.42, t + b * 0.6) + 10 * noise((i / (POINTS - 1)) * 3.4 + b * 9, t * 1.4 + 30))),
      width: row().map((_, i) => wide * (13 + 12 * noise((i / (POINTS - 1)) * 2.1 + b * 5, t + 12))),
      uneven: row().map((_, i) => noise((i / (POINTS - 1)) * 1.9 + b * 13, t * 0.8 + 50)),
    }));
  }

  /** Three guides through each layer (lower, middle, upper) hear the sound a moment apart and glide to it. */
  private glide(dt: number): void {
    const voice = this.level > 0.05;
    const towards = ({ at, speed }: Glide, follow: number, goal: (i: number) => number) => {
      const f = follow * 2 * Math.PI;
      for (let i = 0; i < POINTS; i++) {
        speed[i] += dt * f * (f * (goal(i) - at[i]) - 2 * speed[i]);
        at[i] += dt * speed[i];
      }
    };
    ANSWER.forEach((answer, b) => {
      for (let g = 0; g < 3; g++) {
        const { broad, near, open, lift } = this.lately[g * 2 + b];
        const close = g / 2;
        towards(this.move[b * 3 + g], voice ? answer.follow - 0.22 * g : 0.62 + 0.08 * g, (i) => -(broad[i] * (1 - close) + near[i] * close) * answer.move - lift * 16);
        towards(this.open[b * 3 + g], voice ? 1.76 : 0.6, (i) => open[i] * answer.open);
      }
    });
  }

  /** The strands between the guides. Neighbours move almost alike, and their spacing is uneven and always open. */
  private shape(): void {
    const own = 1 - 0.78 * clamp(this.speech * 2);
    for (let b = 0; b < LAYERS; b++) {
      const { middle, width, uneven } = this.lying[b];
      const [low, mid, high] = this.move.slice(b * 3).map((g) => g.at);
      const [w0, w1, w2] = this.open.slice(b * 3).map((g) => g.at);
      for (let l = 0; l < DEPTH; l++) {
        const s = (l / (DEPTH - 1)) * 2 - 1;
        const [a, c, d] = [0.5 * s * (s - 1), 1 - s * s, 0.5 * s * (s + 1)];
        for (let i = 0; i < POINTS; i++) {
          const apart = Math.max(10, width[i] + (w0[i] + w1[i] + w2[i]) / 3);
          this.strands[(b * DEPTH + l) * POINTS + i] = OPEN[i] * (middle[i] * own + low[i] * a + mid[i] * c + high[i] * d + (s + 0.22 * uneven[i] * c) * (b === 1 ? -apart : apart));
        }
      }
    }
  }

  /** A particle appears near the wave. From then on, the wave doesn't move it. */
  private appear(p: Particle, i: number): void {
    const r = this.random;
    const [height, , , width] = this.now;
    const veil = i % 3;
    p.x = r() * 1.06 - 0.03;
    p.y = (Math.sin(p.x * 9.6 - veil * 0.92 + 0.3) * height * 0.8 + (r() * 2 - 1) * width * 0.6) * 0.8 + (r() + r() + r() - 1.5) * 56;
    p.vx = p.vy = p.age = 0;
    p.life = 13 + r() * 15;
    p.heading = r() * 6.283;
  }

  /** Each follows its own slowly turning heading and a faint current of air, and turns back before the words. Speech doesn't touch them. */
  private drift(dt: number, place: Place): void {
    const t = this.time;
    const ease = 1 - Math.exp(-dt * 0.9);
    this.particles.forEach((p, i) => {
      if ((p.age += dt) > p.life) this.appear(p, i);
      const heading = p.heading + 1.5 * Math.sin(t * p.turn + p.phase) + 0.7 * Math.sin(t * p.turn * 2.3 + p.phase * 3);
      const a = p.x * place.width * 0.0085 + t * 0.045;
      const b = p.y * 0.0125 - t * 0.036;
      const x = Math.cos(heading) * p.speed + 3.5 * Math.sin(b + p.phase + 1.7 * Math.sin(a * 0.6));
      let y = Math.sin(heading) * p.speed * 0.9 + 3 * Math.sin(a + p.phase * 0.7 + 1.3 * Math.sin(b * 0.8));
      const beside = smooth(clamp((Math.abs(p.x - place.middle) - place.column + 0.05) / 0.2));
      const beyond = Math.abs(p.y) - (34 + 58 * p.reach) * (1 + 1.1 * beside);
      if (beyond > 0) y -= Math.sign(p.y) * Math.min(beyond * 0.22, p.speed * 1.5);
      // The few large, blurred ones are nearer, so they move a little faster.
      const near = this.points[i * 8 + 6] > 0.955 ? 1.5 : 1;
      p.vx += (x * near - p.vx) * ease;
      p.vy += (y * near - p.vy) * ease;
      p.x += (p.vx * dt) / place.width;
      p.y += p.vy * dt;
      this.points[i * 8] = (p.x + 0.04) / 1.08;
      this.points[i * 8 + 1] = p.y;
      this.points[i * 8 + 2] = smooth(clamp(Math.min(p.age / 2.6, (p.life - p.age) / 3.4)));
    });
  }
}

const WAVE_VERTEX = `precision highp float;
attribute vec4 a; attribute vec4 r;
uniform vec2 size; uniform float centre, scale, time, light, speech, travelling, reach, pixels, part, middle, column; uniform sampler2D strands;
varying vec4 colour; varying float across;
// Where strand s (-1 to 1) of a layer is at u, from the left (0) to the right (1), between the points of WaveMotion.
float point(float i, float row) { return texture2D(strands, vec2((i + .5) / ${POINTS}., (row + .5) / ${LAYERS * DEPTH}.)).x; }
float strand(float u, float s, float veil) {
  float i = clamp(u, 0., 1.) * ${POINTS - 1}., l = (s * .5 + .5) * ${DEPTH - 1}., a = min(floor(i), ${POINTS - 2}.), b = min(floor(l), ${DEPTH - 2}.), row = veil * ${DEPTH}. + b;
  float y = mix(mix(point(a, row), point(a + 1., row), i - a), mix(point(a, row + 1.), point(a + 1., row + 1.), i - a), l - b);
  return y / sqrt(1. + y * y / 13500.);
}
void main() {
  float u = a.x, s = a.y, veil = a.z, x = u * 1.08 - .04, y;
  float seen = .14 + .86 / (1. + exp((abs(u - .5) * 2. - reach) * 12.));
  if (travelling > .02) { float k = (u - mod(time * .12 + veil * .06, 1.4) + .2) / .11; seen *= 1. + travelling * 1.3 * exp(-k * k); }
  float alpha = smoothstep(0., .26, u) * smoothstep(1., .74, u) * (light + ${STRONG} * speech) * seen;
  vec3 aqua = vec3(.20, .70, .76), mint = vec3(.42, .92, .72), pale = vec3(.80, 1., .93);
  vec3 tint = mix(aqua, mint, smoothstep(-.9, .9, s + sin(u * 5. + veil * 2.) * .6));
  if (part < .5) { // a layer: brighter where it folds, with soft edges and light that comes and goes along it
    y = strand(u, s, veil);
    float slope = abs(strand(u, s + .04, veil) - strand(u, s - .04, veil)) / .08;
    float drift = .62 + .38 * sin(u * 4.1 + veil * 2.3 + time * .11) * sin(u * 2.3 - veil * 1.7 - time * .07);
    across = 0.; colour = vec4(tint, alpha * drift * (.05 + 4.2 / (slope + 30.)) * pow(1. - s * s, 1.35) * (veil < .5 ? 1. : .8));
  } else if (part < 1.5) { // a strand, fine or blurred, or the soft glow around some of them (r.z is 2)
    y = strand(u, s, veil);
    float glow = step(1.5, r.z), d = .5 + .5 * sin(u * (2.4 + r.x * 3.4) + r.y * 6.28 + time * (.05 + .09 * r.w)), blurred = step(.62, r.x) * (1. - glow);
    float half_ = mix(mix(mix(2.6, 6., r.z * r.z), 15., blurred), 54., glow);
    vec2 side = normalize(vec2(-(strand(u + .0046, s, veil) - strand(u - .0046, s, veil)) / (.00994 * size.x), 1.));
    x += mix(side.x, 0., glow) * a.w * half_ / size.x; y += mix(side.y, 1., glow) * a.w * half_;
    across = a.w; colour = vec4(mix(tint, pale, .15 + .5 * min(r.z, 1.) * (1. - glow)), alpha * mix(d * d * (3. - 2. * d) * (.3 + .7 * r.w * r.w) * (1. - .45 * s * s) * (veil < .5 ? 1. : .8) * mix(1., .45, blurred), .17, glow));
  } else { // a particle, placed by WaveMotion
    float near = step(.955, r.z), g = pow(r.x, 2.6), beside = smoothstep(column, column + .13, abs(x - middle));
    y = s;
    float clear = mix(smoothstep(124., 96., -y), smoothstep(260., 150., -y), beside) * mix(smoothstep(138., 108., y), smoothstep(240., 140., y), beside);
    across = 2.;
    colour = vec4(mix(mix(aqua, mint, .35 + .6 * r.y), pale, .25 + .65 * g), light * a.z * smoothstep(-.03, .08, u) * smoothstep(1.03, .92, u) * clear * (.78 + .22 * sin(time * (.2 + r.x * .25) + r.w * 60.)) * seen * mix(.38 + .6 * g, .25, near));
    gl_PointSize = pixels * mix(3.7 + 2. * r.z + 4.6 * g, 13. + 11. * r.x, near);
  }
  gl_Position = vec4(x * 2. - 1., 1. - (centre + y * scale) / size.y * 2., 0, 1);
}`;
const WAVE_FRAGMENT = `precision highp float;
varying vec4 colour; varying float across;
void main() {
  float a;
  if (across > 1.5) { a = smoothstep(1., 0., length(gl_PointCoord - .5) * 2.); a *= a * 1.5; }
  else a = exp(-across * across * 30.) * .75 + exp(-across * across * 4.5) * .25 - .003;
  gl_FragColor = vec4(colour.rgb * colour.a * a, 1);
}`;
const MIST_VERTEX = `attribute vec4 a; void main() { gl_Position = vec4(a.xy, 0, 1); }`;
const MIST_FRAGMENT = `precision highp float;
uniform vec2 size; uniform float centre, time, light, pixels, speech;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float sq(float v) { return v * v; }
void main() {
  vec2 p = vec2(gl_FragCoord.x / pixels, size.y - gl_FragCoord.y / pixels), u = p / size; float t = time * .025, dx = u.x - .5;
  vec3 c = mix(vec3(.010, .074, .076), vec3(.016, .125, .115), smoothstep(0., 1., u.y));
  float mist = noise(vec2(u.x * 2.4 + t, u.y * 3. - t)) * .6 + noise(vec2(u.x * 5. - t * 1.4, u.y * 6. + t)) * .4;
  c += vec3(.012, .085, .075) * mist * mist * 1.3;
  c += vec3(.03, .215, .185) * exp(-sq((p.y - centre) / size.y) * 20. - dx * dx * 4.5) * (.32 + .36 * light + .1 * speech) * (.75 + .5 * mist);
  c += vec3(.02, .15, .15) * exp(-sq(u.x - .86) * 7. - sq(u.y + .05) * 7.) + vec3(.015, .11, .085) * exp(-sq(u.x - .1) * 6. - sq(u.y - 1.05) * 6.);
  // A few faint, still points of light, mostly beside the words.
  vec2 cell = floor(p / 46.); float a = hash(cell);
  vec2 spot = vec2(hash(cell + 7.), hash(cell + 13.)) * .6 + .2 + .16 * vec2(sin(time * .2 + a * 40.), cos(time * .16 + a * 50.));
  c += vec3(.35, .85, .72) * step(.9, a) * exp(-sq(length(fract(p / 46.) - spot) * 46.) / (1. + 3. * hash(cell + 3.))) * .2 * (.25 + .75 * smoothstep(.12, .5, abs(dx))) * (.55 + .45 * sin(time * (.3 + a * .5) + a * 90.));
  c *= 1. - .3 * pow(abs(dx) * 2., 2.6);
  // A trace of noise, so the soft gradients show no bands.
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 200., 1);
}`;

const STRANDS: readonly (readonly number[])[] = [
  [-1, -0.88, -0.8, -0.52, -0.42, -0.36, -0.05, 0.1, 0.2, 0.31, 0.6, 0.66, 0.9, 1],
  [-1, -0.92, -0.6, -0.52, -0.1, 0.05, 0.12, 0.5, 0.8, 0.9],
  [-0.9, -0.8, -0.3, -0.18, 0.35, 0.44, 0.52, 0.95],
];

/** Draws the picture. Null when this browser can't: the page then keeps its plain dark green. */
export function wavePainter(canvas: HTMLCanvasElement): ((motion: WaveMotion, place: Place) => void) | null {
  if (typeof WebGLRenderingContext === 'undefined') return null;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  // The strands' places reach the graphics card as a picture of numbers.
  if (!gl?.getExtension('OES_texture_float') || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null;

  const program = (vertex: string, fragment: string) => {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.bindAttribLocation(p, 1, 'r');
    gl.linkProgram(p);
    const places = new Map<string, WebGLUniformLocation | null>();
    const where = (name: string) => (places.has(name) ? places.get(name)! : (places.set(name, gl.getUniformLocation(p, name)), places.get(name)!));
    return { p, where, set: (values: Record<string, number>) => Object.entries(values).forEach(([name, v]) => gl.uniform1f(where(name), v)) };
  };
  const buffer = (points: ArrayLike<number>, use: number = gl.STATIC_DRAW) => {
    const at = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, at);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), use);
    return { at, count: points.length / 8 };
  };
  const wave = program(WAVE_VERTEX, WAVE_FRAGMENT);
  const mist = program(MIST_VERTEX, MIST_FRAGMENT);
  if (![wave, mist].every(({ p }) => gl.getProgramParameter(p, gl.LINK_STATUS))) return null;

  // The same strands on every visit, unevenly wide and bright.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const quad = (into: number[], p: (along: number, across: number) => number[], low: number) => {
    for (const [k, w] of [[0, low], [1, low], [0, 1], [0, 1], [1, low], [1, 1]]) into.push(...p(k, w));
  };
  const veils: number[] = [];
  const strands: number[] = [];
  STRANDS.forEach((places, veil) => {
    for (let j = 0; j < 22; j++) for (let i = 0; i < 120; i++) quad(veils, (k, w) => [(i + k) / 120, (j + w) / 11 - 1, veil, 0, 0, 0, 0, 0], 0);
    [-0.45, 0.45, ...places].forEach((s, j) => {
      const own = [random(), random(), j < 2 ? 2 : random(), random()];
      for (let i = 0; i < 220; i++) quad(strands, (k, w) => [(i + k) / 220, s, veil, w, ...own], -1);
    });
  });
  const parts = { veils: buffer(veils), strands: buffer(strands), particles: buffer(new Float32Array(PARTICLES * 8), gl.DYNAMIC_DRAW), page: buffer([-1, -1, 0, 0, 0, 0, 0, 0, 3, -1, 0, 0, 0, 0, 0, 0, -1, 3, 0, 0, 0, 0, 0, 0]) };
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);

  const paint = (part: { at: WebGLBuffer | null; count: number }, as: number, points?: Float32Array<ArrayBuffer>) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.at);
    if (points) gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.drawArrays(as, 0, part.count);
  };

  return (motion, place) => {
    const pixels = Math.min(1.5, devicePixelRatio || 1);
    const [w, h] = [Math.round(place.width * pixels), Math.round(place.height * pixels)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    const [, , , , light, travelling] = motion.now;
    const { speech } = motion;

    gl.disable(gl.BLEND);
    gl.useProgram(mist.p);
    gl.uniform2f(mist.where('size'), place.width, place.height);
    mist.set({ centre: place.y, time: motion.time, light, pixels, speech });
    paint(parts.page, gl.TRIANGLES);

    gl.enable(gl.BLEND);
    gl.useProgram(wave.p);
    gl.uniform2f(wave.where('size'), place.width, place.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, POINTS, LAYERS * DEPTH, 0, gl.LUMINANCE, gl.FLOAT, motion.strands);
    wave.set({ centre: place.y, scale: place.scale, time: motion.time, light, speech, travelling, reach: motion.reach, pixels, middle: place.middle, column: place.column });
    wave.set({ part: 0 });
    paint(parts.veils, gl.TRIANGLES);
    wave.set({ part: 1 });
    paint(parts.strands, gl.TRIANGLES);
    wave.set({ part: 2 });
    paint(parts.particles, gl.POINTS, motion.points as Float32Array<ArrayBuffer>);
  };
}
