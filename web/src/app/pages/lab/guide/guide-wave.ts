/**
 * A Conversation Guide (Lab only): the picture behind the conversation. Three sheer veils carry 32 strands,
 * and 650 particles drift around them. The wave swells with the person's real voice and with the Guide's,
 * and says whose turn it is; the words beside it always say the same.
 */
export type Mood = 'start' | 'listening' | 'writing' | 'sending' | 'waiting' | 'speaking' | 'rest';

/** Height, speed, how far a voice lifts it, width, light, and whether a light travels along it. */
type Look = readonly [height: number, speed: number, voice: number, width: number, light: number, travelling: number];
export const LOOKS: Record<Mood, Look> = {
  start: [50, 0.14, 0, 60, 0.88, 0],
  listening: [56, 0.32, 40, 70, 1, 0],
  writing: [48, 0.2, 0, 58, 0.8, 1],
  sending: [34, 0.14, 0, 42, 0.95, 0],
  waiting: [34, 0.05, 0, 44, 0.8, 0],
  speaking: [76, 0.42, 50, 80, 1.08, 0],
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
/** The newest sound is in the middle and moves outwards, the same on both sides: this many steps, this far apart. */
const SOUNDS = 48;
const SOUND_STEP = 0.055;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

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
  readonly sounds = new Float32Array(SOUNDS);
  readonly particles: Particle[] = [];
  /** Per particle: place across, place up or down, how visible, 0, and four numbers that never change. */
  readonly points = new Float32Array(PARTICLES * 8);
  time = 0;
  phase = 0;
  voice = 0;
  /** How far from the middle the light reaches: it draws in while there's time to correct. */
  reach = 1.3;
  private mood: Mood = 'start';
  private sinceMood = 9;
  private sinceSound = 0;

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
  }

  /** `level` is how loud the voice is, from 0 to 1. `left` is how much of the time to correct is left, or null. */
  step(dt: number, mood: Mood, level: number, left: number | null, place: Place): void {
    if (mood !== this.mood) this.sinceMood = 0;
    this.mood = mood;
    this.sinceMood += dt;
    this.time += dt;
    const look = LOOKS[mood];
    const ease = 1 - Math.exp(-dt * 1.9);
    for (let i = 0; i < look.length; i++) this.now[i] += (look[i] - this.now[i]) * ease;
    this.phase += dt * this.now[1];

    const heard = look[2] ? Math.min(1, 1.15 * level ** 1.5) : 0;
    this.voice += (heard - this.voice) * (1 - Math.exp(-dt * 7));
    for (this.sinceSound += dt; this.sinceSound > SOUND_STEP; this.sinceSound -= SOUND_STEP) {
      this.sounds.copyWithin(1, 0);
      this.sounds[0] = this.voice;
    }
    // When the turn changes, what's left of one voice mustn't look like the other's.
    if (this.sinceMood < 1) for (let i = 1; i < SOUNDS; i++) this.sounds[i] *= Math.exp(-dt * 5);

    this.reach += ((left === null ? 1.3 : left * 0.75) - this.reach) * (1 - Math.exp(-dt * (left === null ? 2 : 6)));
    this.drift(dt, place);
  }

  /** For reduced motion: the wave as it is in this mood, standing still. */
  settle(mood: Mood): void {
    LOOKS[mood].forEach((v, i) => (this.now[i] = v));
    for (let i = 0; i < SOUNDS; i++) this.sounds[i] = LOOKS[mood][2] ? 0.35 + 0.3 * Math.sin(i * 0.3) : 0;
  }

  /** A particle appears near the wave. From then on, the wave doesn't move it. */
  private appear(p: Particle, i: number): void {
    const r = this.random;
    const [height, , , width] = this.now;
    const veil = i % 3;
    p.x = r() * 1.06 - 0.03;
    p.y = (Math.sin(p.x * 9.6 - this.phase - veil * 0.92 + 0.3) * height * 0.8 + (r() * 2 - 1) * width * 0.6) * 0.8 + (r() + r() + r() - 1.5) * 56;
    p.vx = p.vy = p.age = 0;
    p.life = 13 + r() * 15;
    p.heading = r() * 6.283;
  }

  /** Each follows its own slowly turning heading and a faint current of air, and turns back before the words. */
  private drift(dt: number, place: Place): void {
    const t = this.time;
    const pace = (0.6 + this.now[1] * 1.5) * (1 + 0.25 * this.voice);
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
      p.vx += (x * pace * near - p.vx) * ease;
      p.vy += (y * pace * near - p.vy) * ease;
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
uniform vec2 size; uniform float centre, scale, phase, time, height, lift, width, light, travelling, reach, pixels, part, middle, column;
uniform float sounds[${SOUNDS}];
varying vec4 colour; varying float across;
float at(float f) { f = clamp(f, 0., 46.9); int i = int(f); return mix(sounds[i], sounds[i + 1], fract(f)); }
float voice(float u) { float f = sqrt((u - .5) * (u - .5) + .0012) * 92.; return (at(f) * 2. + at(f + 2.5) + at(f - 2.5) + at(f + 5.) + at(f - 5.)) / 6.; }
// The height of strand s of a veil at u, from the left (0) to the right (1).
float strand(float u, float s, float veil, float e) {
  float f = phase + veil * .5, ends = pow(max(sin(3.14159 * u), 0.), .6), fold = sin(u * 5.4 - f * .4 + veil * 1.4);
  float wave = sin(u * 9.6 - f + .3 - veil * .42) * (.8 + .2 * sin(u * 3.7 + f * .3)) + sin(u * 4.3 - f * .55 + veil * .9) * .34 + sin(u * 15. - f * 1.3 + veil * 2.) * .07;
  float twist = u * (5.6 + veil * 1.1) + f * .5 + veil * 1.5 + s * .95;
  float wide = width * (1. + .5 * e) * (.4 + .6 * fold * fold);
  float y = (wave * (height + lift * e) * (1. - .13 * veil) + s * wide * cos(twist) + sin(twist * .7 + veil) * wide * .3) * (.34 + .66 * ends);
  return y / sqrt(1. + y * y / 15000.);
}
void main() {
  float u = a.x, s = a.y, veil = a.z, e = voice(u), x = u * 1.08 - .04, y;
  float seen = .14 + .86 / (1. + exp((abs(u - .5) * 2. - reach) * 12.));
  if (travelling > .02) { float k = (u - mod(time * .12 + veil * .06, 1.4) + .2) / .11; seen *= 1. + travelling * 1.3 * exp(-k * k); }
  float alpha = smoothstep(0., .26, u) * smoothstep(1., .74, u) * light * (1. + .35 * e) * seen;
  vec3 aqua = vec3(.20, .70, .76), mint = vec3(.42, .92, .72), pale = vec3(.80, 1., .93);
  vec3 tint = mix(aqua, mint, smoothstep(-.9, .9, s + sin(u * 5. + veil * 2.) * .6));
  if (part < .5) { // a veil: brighter where it folds
    y = strand(u, s, veil, e);
    float slope = abs(strand(u, s + .04, veil, e) - strand(u, s - .04, veil, e)) / .08;
    across = 0.; colour = vec4(tint, alpha * (.04 + 3.6 / (slope + 24.)) * (1. - s * s * s * s) * (veil < .5 ? 1. : .72));
  } else if (part < 1.5) { // a strand, or the soft glow around some of them (r.z is 2)
    y = strand(u, s, veil, e);
    float glow = step(1.5, r.z), d = .5 + .5 * sin(u * (3. + r.x * 4.) + r.y * 6.28 + phase * .35);
    float half_ = mix(mix(3., 10., r.z * r.z) * (.65 + .5 * d), 46., glow);
    vec2 side = normalize(vec2(-(strand(u + .002, s, veil, e) - y) / (.00216 * size.x), 1.));
    x += side.x * a.w * half_ / size.x; y += side.y * a.w * half_;
    across = a.w; colour = vec4(mix(tint, pale, .15 + .5 * min(r.z, 1.) * (1. - glow)), alpha * mix(mix(.2, 1., d * d) * (.2 + .52 * r.w * r.w) * (veil < .5 ? 1. : .74), .13, glow));
  } else { // a particle, placed by WaveMotion
    float near = step(.955, r.z), g = pow(r.x, 2.6), beside = smoothstep(column, column + .13, abs(x - middle));
    y = s;
    float clear = mix(smoothstep(124., 96., -y), smoothstep(260., 150., -y), beside) * mix(smoothstep(138., 108., y), smoothstep(240., 140., y), beside);
    across = 2.;
    colour = vec4(mix(mix(aqua, mint, .35 + .6 * r.y), pale, .25 + .65 * g), light * a.z * smoothstep(-.03, .08, u) * smoothstep(1.03, .92, u) * clear * (.78 + .22 * sin(time * (.2 + r.x * .25) + r.w * 60.)) * seen * (1. + .2 * e) * mix(.38 + .6 * g, .25, near));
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
uniform vec2 size; uniform float centre, time, light, pixels, voice;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float sq(float v) { return v * v; }
void main() {
  vec2 p = vec2(gl_FragCoord.x / pixels, size.y - gl_FragCoord.y / pixels), u = p / size; float t = time * .025, dx = u.x - .5;
  vec3 c = mix(vec3(.010, .074, .076), vec3(.016, .125, .115), smoothstep(0., 1., u.y));
  float mist = noise(vec2(u.x * 2.4 + t, u.y * 3. - t)) * .6 + noise(vec2(u.x * 5. - t * 1.4, u.y * 6. + t)) * .4;
  c += vec3(.012, .085, .075) * mist * mist * 1.3;
  c += vec3(.03, .215, .185) * exp(-sq((p.y - centre) / size.y) * 20. - dx * dx * 4.5) * (.32 + .36 * light + .2 * voice) * (.75 + .5 * mist);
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
  if (!gl) return null;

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
    const [height, , lift, width, light, travelling] = motion.now;

    gl.disable(gl.BLEND);
    gl.useProgram(mist.p);
    gl.uniform2f(mist.where('size'), place.width, place.height);
    mist.set({ centre: place.y, time: motion.time, light, pixels, voice: motion.voice });
    paint(parts.page, gl.TRIANGLES);

    gl.enable(gl.BLEND);
    gl.useProgram(wave.p);
    gl.uniform2f(wave.where('size'), place.width, place.height);
    gl.uniform1fv(wave.where('sounds'), motion.sounds);
    wave.set({ centre: place.y, scale: place.scale, phase: motion.phase, time: motion.time, height, lift, width, light, travelling, reach: motion.reach, pixels, middle: place.middle, column: place.column });
    wave.set({ part: 0 });
    paint(parts.veils, gl.TRIANGLES);
    wave.set({ part: 1 });
    paint(parts.strands, gl.TRIANGLES);
    wave.set({ part: 2 });
    paint(parts.particles, gl.POINTS, motion.points as Float32Array<ArrayBuffer>);
  };
}
