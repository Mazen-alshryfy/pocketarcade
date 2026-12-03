import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { createOrbitState, launch, LAUNCH_SPEED, POINTS_PER_PLANET, POINTS_PER_STAR, stepOrbit } from './logic';

const DT = 1 / 120;

describe('orbit hop logic', () => {
  it('starts orbiting the first planet with planets generated ahead', () => {
    const s = createOrbitState(createRng(1));
    expect(s.planets.length).toBeGreaterThanOrEqual(6);
    const p = s.planets[0]!;
    const a0 = s.angle;
    stepOrbit(s, DT);
    expect(s.angle).not.toBe(a0);
    expect(Math.hypot(s.sat.x - p.x, s.sat.y - p.y)).toBeCloseTo(p.orbit, 5);
    // Each planet is above the previous one.
    for (let i = 1; i < s.planets.length; i++) expect(s.planets[i]!.y).toBeLessThan(s.planets[i - 1]!.y);
  });

  it('launches along the orbit tangent', () => {
    const s = createOrbitState(createRng(2));
    const p = s.planets[0]!;
    expect(launch(s)).toBe(true);
    expect(Math.hypot(s.vel.x, s.vel.y)).toBeCloseTo(LAUNCH_SPEED, 5);
    const rx = s.sat.x - p.x;
    const ry = s.sat.y - p.y;
    expect(rx * s.vel.x + ry * s.vel.y).toBeCloseTo(0, 3); // perpendicular to radius
    expect(launch(s)).toBe(false); // no double launch mid-flight
  });

  it('captures the next planet and scores', () => {
    const s = createOrbitState(createRng(3));
    const next = s.planets[1]!;
    s.flying = true;
    s.sat = { x: next.x, y: next.y + next.orbit + 2 };
    s.vel = { x: 0, y: -LAUNCH_SPEED };
    const events = [];
    for (let i = 0; i < 10; i++) events.push(...stepOrbit(s, DT));
    expect(events).toContain('capture');
    expect(s.current).toBe(1);
    expect(s.score).toBe(POINTS_PER_PLANET);
    expect(s.flying).toBe(false);
  });

  it('collects stars in flight', () => {
    const s = createOrbitState(createRng(4));
    // Find a spot clear of every orbit ring so only the star is involved.
    let spot = { x: 0, y: 0 };
    for (let y = 600; y > -400 && !spot.x; y -= 10)
      for (let x = 40; x < 440; x += 10)
        if (s.planets.every((p) => Math.hypot(p.x - x, p.y - y) > p.orbit + 40)) {
          spot = { x, y };
          break;
        }
    s.stars = [{ x: spot.x, y: spot.y, taken: false }];
    s.flying = true;
    s.sat = { x: spot.x, y: spot.y + 20 };
    s.vel = { x: 0, y: -LAUNCH_SPEED };
    const events = [];
    for (let i = 0; i < 10; i++) events.push(...stepOrbit(s, DT));
    expect(events).toContain('star');
    expect(s.score).toBe(POINTS_PER_STAR);
  });

  it('ends the run when the satellite leaves the screen', () => {
    const s = createOrbitState(createRng(5));
    s.flying = true;
    s.sat = { x: 470, y: s.sat.y };
    s.vel = { x: LAUNCH_SPEED, y: 0 };
    const events = [];
    for (let i = 0; i < 60 && !s.over; i++) events.push(...stepOrbit(s, DT));
    expect(events).toContain('over');
    expect(s.over).toBe(true);
  });

  it('can always reach the next planet with the right timing', () => {
    // Sample launch angles; at least one must capture planet 1.
    for (let seed = 1; seed <= 20; seed++) {
      let reached = false;
      for (let k = 0; k < 360 && !reached; k += 2) {
        const s = createOrbitState(createRng(seed));
        s.angle = (k * Math.PI) / 180;
        stepOrbit(s, 0);
        launch(s);
        for (let i = 0; i < 400 && s.flying && !s.over; i++) stepOrbit(s, DT);
        reached = s.current >= 1;
      }
      expect(reached, `seed ${seed}`).toBe(true);
    }
  });
});
