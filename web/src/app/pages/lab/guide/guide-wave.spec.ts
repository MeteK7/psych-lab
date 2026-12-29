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
  it('has 650 particles, and moving the wave doesn’t move them', () => {
    const [one, other] = [new WaveMotion(seeded()), new WaveMotion(seeded())];
    expect(one.particles).toHaveLength(PARTICLES);
    expect(PARTICLES).toBe(650);
    const before = one.particles.map((p) => ({ x: p.x, y: p.y, age: p.age }));
    other.phase += 2;
    run(one, 5, 'speaking', 0, null);
    run(other, 5, 'speaking', 0, null);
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

  it('moves with a voice only when someone is speaking or listened to, and forgets it when the turn changes', () => {
    const m = new WaveMotion(seeded());
    run(m, 3, 'speaking', 0.8, null);
    expect(m.sounds[0]).toBeGreaterThan(0.5);
    run(m, 1, 'listening', 0, null);
    expect(Math.max(...m.sounds)).toBeLessThan(0.05);
    run(m, 2, 'waiting', 0.8, null);
    expect(Math.max(...m.sounds)).toBeLessThan(0.05);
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
