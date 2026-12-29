import { WINDOW } from './guide-ears';
import type { Sounding } from './guide-hearing';
import { BANDS, Hearing } from './guide-hearing';
import { pieceOf, wavOf } from './guide-voice-device';
import { DEPTH, LAYERS, LOOKS, PARTICLES, POINTS, WaveMotion } from './guide-wave';
import type { Place } from './guide-wave';

const PLACE: Place = { width: 1440, height: 900, y: 600, scale: 1, middle: 0.5, column: 0.26 };
/** The same numbers every time. */
const seeded = () => {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};
const run = (m: WaveMotion, seconds: number, mood: Parameters<WaveMotion['step']>[1], level: number, left: number | null, shape = HUM) => {
  for (let i = 0; i < seconds * 30; i++) m.step(1 / 30, mood, level ? { level, shape, pitch: 0 } : null, left, PLACE);
};
/** A deep sound, as in "oo", and a sharp one, as in "s". */
const HUM = Float32Array.from({ length: BANDS }, (_, k) => Math.tanh((14 - k) / 6));
const HISS = HUM.map((v) => -v);
const RESTING = () => {
  const m = new WaveMotion(seeded());
  run(m, 3, 'listening', 0, null);
  return m;
};
/** How far apart the layers' outermost strands are, on average, or how much two pictures differ. */
const height = (m: WaveMotion) => {
  let sum = 0;
  for (let i = 0; i < POINTS; i++) {
    const at = Array.from({ length: LAYERS * DEPTH }, (_, l) => m.strands[l * POINTS + i]);
    sum += Math.max(...at) - Math.min(...at);
  }
  return sum / POINTS;
};
const difference = (a: Float32Array, b: Float32Array) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

describe('the wave behind the conversation', () => {
  it('has 650 particles, and speech doesn’t move them', () => {
    const [one, other] = [new WaveMotion(seeded()), new WaveMotion(seeded())];
    expect(one.particles).toHaveLength(PARTICLES);
    expect(PARTICLES).toBe(650);
    const before = one.particles.map((p) => ({ x: p.x, y: p.y, age: p.age }));
    run(one, 5, 'speaking', 0, null);
    run(other, 5, 'speaking', 1, null);
    const drifted = one.particles.map((p, i) => ({ p, q: other.particles[i], was: before[i] })).filter(({ p, was }) => p.age > was.age);
    expect(drifted.length).toBeGreaterThan(300);
    for (const { p, q } of drifted) expect([q.x, q.y]).toEqual([p.x, p.y]);
    // They spread in all four directions.
    for (const way of [(d: number[]) => d[0] > 0, (d: number[]) => d[0] < 0, (d: number[]) => d[1] > 0, (d: number[]) => d[1] < 0]) expect(drifted.filter(({ p, was }) => way([p.x - was.x, p.y - was.y])).length).toBeGreaterThan(drifted.length / 4);
  });

  it('keeps the particles clear of the words above it', () => {
    const m = new WaveMotion(seeded());
    run(m, 40, 'speaking', 0.7, null);
    expect(Math.min(...m.particles.filter((p) => Math.abs(p.x - 0.5) < 0.15).map((p) => p.y))).toBeGreaterThan(-150);
  });

  it('answers both voices alike, grows with the speech, and settles into a slow flow in silence', () => {
    expect(LOOKS.speaking).toEqual(LOOKS.listening);
    const heights = [0, 0.3, 0.9].map((level) => {
      const m = RESTING();
      run(m, 1.5, 'speaking', level, null);
      return height(m);
    });
    expect(heights[1]).toBeGreaterThan(heights[0] * 1.2);
    expect(heights[2]).toBeGreaterThan(heights[1] * 1.5);
    const m = RESTING();
    run(m, 1.5, 'listening', 0.9, null);
    run(m, 4, 'listening', 0, null);
    expect(height(m)).toBeLessThan(heights[0] * 1.3);
    const before = m.strands.slice();
    run(m, 1, 'listening', 0, null);
    expect(difference(before, m.strands)).toBeGreaterThan(0.05);
    expect(difference(before, m.strands)).toBeLessThan(8);
    // While the answer is awaited, a sound means nothing.
    run(m, 1, 'waiting', 0.9, null);
    expect(m.speech).toBeLessThan(0.05);
  });

  it('takes its shape from the sound: the same sound the same way, another one differently', () => {
    const [one, again, other] = [HUM, HUM, HISS].map((shape) => {
      const m = RESTING();
      run(m, 1, 'listening', 0.7, null, shape);
      return m.strands;
    });
    expect(difference(one, again)).toBe(0);
    expect(difference(one, other)).toBeGreaterThan(40);
  });

  it('glides: strands never swing past where the sound takes them, tighten into a bundle or close to a point', () => {
    const m = RESTING();
    let was = m.strands[7 * POINTS + 60];
    const steps: number[] = [];
    for (let i = 0; i < 60; i++) {
      run(m, 1 / 30, 'listening', 0.8, null);
      steps.push(m.strands[7 * POINTS + 60] - was);
      was = m.strands[7 * POINTS + 60];
    }
    // At first, the shape it had by itself still fades.
    expect(steps.slice(3).filter((d) => d > 0.05)).toEqual([]);
    expect(Math.min(...steps)).toBeLessThan(-3);
    for (let b = 0; b < LAYERS; b++) for (let i = 0; i < POINTS; i++) expect(Math.abs(m.strands[(b * DEPTH + DEPTH - 1) * POINTS + i] - m.strands[b * DEPTH * POINTS + i])).toBeGreaterThan(3);
  });

  it('draws its light in while there’s time to correct, and is lowest when the microphone is off', () => {
    const m = new WaveMotion(seeded());
    run(m, 2, 'sending', 0, 0.2);
    expect(m.reach).toBeLessThan(0.2);
    run(m, 3, 'waiting', 0, null);
    expect(m.reach).toBeGreaterThan(1.2);
    for (const [mood, look] of Object.entries(LOOKS)) if (mood !== 'rest') expect([look[0], look[4]].every((v, i) => v > [LOOKS.rest[0], LOOKS.rest[4]][i])).toBe(true);
  });
});

describe('how the wave hears a voice', () => {
  /** Syllables, five a second and every second one quieter, in a room with steady noise, or only the noise. */
  const said = (voice: number, room: number, seconds = 5, speech = true, ear = new Hearing()) => {
    const random = seeded();
    let n = 0;
    const piece = (strength: number) => Float32Array.from({ length: WINDOW }, () => (random() * 2 - 1) * room + (Math.sin(++n * 0.06) + Math.sin(n * 0.12) + Math.sin(n * 0.18)) * 0.5 * strength);
    // The room is heard for a moment first.
    for (let i = 0; i < 30; i++) (ear.judged(0), ear.heard(piece(0)));
    return Array.from({ length: Math.round(seconds * 31) }, (_, i) => {
      ear.judged(speech ? 0.9 : 0.1);
      return ear.heard(piece(i % 6 < 3 ? voice * (i % 12 < 6 ? 1 : 0.4) : 0)).level;
    });
  };
  const at = (levels: number[], when: (i: number) => boolean) => {
    const some = levels.filter((_, i) => i > 93 && when(i));
    return some.reduce((a, b) => a + b, 0) / some.length;
  };
  const [strong, weak, none] = [(i: number) => i % 12 < 3, (i: number) => i % 12 >= 6 && i % 12 < 9, (i: number) => i % 6 >= 3];

  it('is alike for a very quiet and a loud voice, and shows which syllables are stronger', () => {
    const all = [0.004, 0.1, 0.6].map((voice) => said(voice, voice / 100));
    for (const levels of all) {
      expect(at(levels, strong)).toBeGreaterThan(0.45);
      expect(at(levels, weak)).toBeLessThan(at(levels, strong) - 0.15);
      expect(at(levels, none)).toBeLessThan(0.02);
    }
    expect(Math.max(...all.map((l) => at(l, strong))) - Math.min(...all.map((l) => at(l, strong)))).toBeLessThan(0.3);
  });

  it('counts silence and steady noise as nothing, however loud, and a clatter as little', () => {
    for (const room of [0, 0.001, 0.05, 0.3]) expect(Math.max(...said(0, room))).toBeLessThan(0.05);
    expect(Math.max(...said(0.3, 0.002, 4, false).slice(15))).toBeLessThan(0.36);
  });

  it('gets used to a voice that becomes much quieter', () => {
    const ear = new Hearing();
    said(0.5, 0.0005, 4, true, ear);
    expect(at(said(0.03, 0.0005, 8, true, ear), strong)).toBeGreaterThan(0.3);
  });

  it('tells a deep sound from a sharp one', () => {
    const shape = (hertz: number): Sounding['shape'] => {
      const ear = new Hearing();
      ear.next(new Float32Array(WINDOW));
      let n = 0;
      let heard!: Sounding;
      for (let i = 0; i < 8; i++) heard = ear.next(Float32Array.from({ length: WINDOW }, () => 0.1 * Math.sin((2 * Math.PI * hertz * n++) / 16_000)));
      return heard.shape;
    };
    const top = (hertz: number) => shape(hertz).indexOf(Math.max(...shape(hertz)));
    expect(top(300)).toBeLessThan(top(1500));
    expect(top(1500)).toBeLessThan(top(5000));
  });

  it('hears the Guide’s own recording as a microphone would, whatever its rate', () => {
    for (const rate of [16_000, 24_000, 44_100]) {
      const wav = new DataView(wavOf(Float32Array.from({ length: rate }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 200 * i) / rate)), rate));
      const piece = pieceOf(wav, 3);
      expect(piece).toHaveLength(WINDOW);
      piece.forEach((v, i) => expect(Math.abs(v - 0.5 * Math.sin((2 * Math.PI * 200 * (3 * WINDOW + i)) / 16_000))).toBeLessThan(0.06));
      expect(Math.max(...pieceOf(wav, 40))).toBe(0);
    }
  });
});
