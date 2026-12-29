import { Intensity, WINDOW, decibels } from './guide-ears';
import { LOOKS, PARTICLES, WaveMotion } from './guide-wave';
import type { Place } from './guide-wave';

const PLACE: Place = { width: 1440, height: 900, y: 600, scale: 1, middle: 0.5, column: 0.26 };
/** The same numbers every time. */
const seeded = () => {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};
const run = (m: WaveMotion, seconds: number, ...rest: [Parameters<WaveMotion['step']>[1], number, number | null]) => {
  for (let i = 0; i < seconds * 30; i++) m.step(1 / 30, ...rest, PLACE);
};

describe('the wave behind the conversation', () => {
  it('has 650 particles, and neither the wave nor speech moves them', () => {
    const [one, other] = [new WaveMotion(seeded()), new WaveMotion(seeded())];
    expect(one.particles).toHaveLength(PARTICLES);
    expect(PARTICLES).toBe(650);
    const before = one.particles.map((p) => ({ x: p.x, y: p.y, age: p.age }));
    other.phase += 2;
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

  it('answers both voices alike: a syllable at once, its strength over a second, and a slow flow in silence', () => {
    expect(LOOKS.speaking).toEqual(LOOKS.listening);
    const m = new WaveMotion(seeded());
    run(m, 0.1, 'listening', 0.8, null);
    expect(m.syllable).toBeGreaterThan(0.6);
    expect(m.speech).toBeLessThan(0.4);
    run(m, 1.5, 'listening', 0.8, null);
    expect(m.speech).toBeGreaterThan(0.7);
    run(m, 0.3, 'listening', 0, null);
    expect(m.syllable).toBeLessThan(0.08);
    expect(m.speech).toBeGreaterThan(0.3);
    run(m, 2, 'speaking', 0, null);
    expect(m.speech).toBeLessThan(0.05);
    const before = m.phase;
    run(m, 1, 'speaking', 0, null);
    expect(m.phase).toBeGreaterThan(before + 0.05);
    run(m, 1, 'waiting', 0.8, null);
    expect(m.syllable).toBeLessThan(0.05);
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

describe('how strongly a voice speaks', () => {
  /** Seconds of steady room noise with syllables in it, five a second and every second one louder, or none. */
  const piece = (random: () => number, room: number, voice: number) => decibels(Float32Array.from({ length: WINDOW }, (_, i) => (random() * 2 - 1) * room + Math.sin(i * 0.2) * voice));
  const said = (voice: number, room: number, seconds = 4, speech = true, ear = new Intensity()) => {
    const random = seeded();
    // The room is heard for a moment first.
    for (let i = 0; i < 30; i++) (ear.judged(0), ear.heard(piece(random, room, 0)));
    return Array.from({ length: Math.round(seconds * 31) }, (_, i) => {
      ear.judged(speech ? 0.9 : 0.1);
      return ear.heard(piece(random, room, i % 6 < 3 ? voice * (i % 12 < 6 ? 1 : 0.4) : 0));
    });
  };
  const at = (levels: number[], when: (i: number) => boolean) => {
    const some = levels.filter((_, i) => i > 31 && when(i));
    return some.reduce((a, b) => a + b, 0) / some.length;
  };

  it('is the same for a quiet and a loud voice, and shows which syllables are stronger', () => {
    const all = [0.01, 0.1, 0.9].map((voice) => said(voice, voice / 100));
    for (const levels of all) {
      expect(at(levels, (i) => i % 12 < 3)).toBeGreaterThan(0.75);
      expect(at(levels, (i) => i % 12 >= 6 && i % 12 < 9)).toBeLessThan(at(levels, (i) => i % 12 < 3) - 0.2);
      expect(at(levels, (i) => i % 6 >= 3)).toBeLessThan(0.02);
    }
    expect(Math.abs(at(all[0], (i) => i % 12 < 3) - at(all[2], (i) => i % 12 < 3))).toBeLessThan(0.1);
  });

  it('counts silence and steady noise as nothing, however loud, and a clatter as little', () => {
    for (const room of [0, 0.001, 0.05, 0.3]) expect(Math.max(...said(0, room))).toBeLessThan(0.05);
    expect(Math.max(...said(0.3, 0.002, 4, false).slice(15))).toBeLessThan(0.36);
  });

  it('gets used to a voice that becomes much quieter', () => {
    const ear = new Intensity();
    said(0.5, 0.0005, 4, true, ear);
    expect(at(said(0.1, 0.0005, 8, true, ear), (i) => i % 12 < 3)).toBeGreaterThan(0.3);
  });
});
