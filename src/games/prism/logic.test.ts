import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  BLUE,
  type Cell,
  DAILY_SPECS,
  generatePuzzle,
  isSolved,
  type Puzzle,
  puzzlePoints,
  RED,
  reflect,
  toggleMirror,
  trace,
} from './logic';

const E = (): Cell => ({ kind: 'empty' });

function board(size: number, place: Record<number, Cell>): Puzzle {
  const cells = Array.from({ length: size * size }, (_, i) => place[i] ?? E());
  return { size, cells, solution: new Map(), par: 0 };
}

describe('prism logic', () => {
  it('reflects beams off both mirror types', () => {
    // right=0, down=1, left=2, up=3
    expect(reflect(0, true)).toBe(3); // "/" turns rightward beams up
    expect(reflect(0, false)).toBe(1); // "\" turns rightward beams down
    expect(reflect(3, true)).toBe(0);
    expect(reflect(2, false)).toBe(3);
  });

  it('routes a beam through a mirror into a target', () => {
    // 3x3: emitter at (0,1) facing right, "/" at (1,1) turns up into target at (1,0)
    const p = board(3, {
      3: { kind: 'emitter', color: RED, dir: 0 },
      4: { kind: 'mirror', slash: true },
      1: { kind: 'target', need: RED },
    });
    expect(isSolved(p)).toBe(true);
    toggleMirror(p, 4);
    expect(isSolved(p)).toBe(false);
    expect(trace(p).beams[0]!.points.at(-1)).toEqual({ x: 1.5, y: 3 }); // exits bottom
  });

  it('mixes colours at a target', () => {
    // red from left, blue from right, both hit the middle target -> magenta
    const p = board(3, {
      3: { kind: 'emitter', color: RED, dir: 0 },
      5: { kind: 'emitter', color: BLUE, dir: 2 },
      4: { kind: 'target', need: RED | BLUE },
    });
    expect(trace(p).arrivals.get(4)).toBe(RED | BLUE);
    expect(isSolved(p)).toBe(true);
  });

  it('only toggles mirrors', () => {
    const p = board(3, { 4: { kind: 'target', need: RED } });
    expect(toggleMirror(p, 4)).toBe(false);
    expect(toggleMirror(p, 0)).toBe(false);
  });

  it('generates solvable, scrambled puzzles for every daily slot', () => {
    for (let seed = 1; seed <= 25; seed++) {
      DAILY_SPECS.forEach((spec, slot) => {
        const p = generatePuzzle(spec, createRng(seed * 31 + slot));
        expect(isSolved(p), `seed ${seed} slot ${slot} starts solved`).toBe(false);
        expect(p.par).toBeGreaterThanOrEqual(2);
        for (const [i, slash] of p.solution) (p.cells[i] as { slash: boolean }).slash = slash;
        expect(isSolved(p), `seed ${seed} slot ${slot} solution`).toBe(true);
        expect(p.cells.some((c) => c.kind === 'target')).toBe(true);
      });
    }
  });

  it('is deterministic for a given seed', () => {
    const a = generatePuzzle(DAILY_SPECS[3]!, createRng(20261204));
    const b = generatePuzzle(DAILY_SPECS[3]!, createRng(20261204));
    expect(JSON.stringify(a.cells)).toBe(JSON.stringify(b.cells));
  });

  it('usually includes colour mixing in the harder puzzles', () => {
    let withMix = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const p = generatePuzzle(DAILY_SPECS[4]!, createRng(seed));
      if (p.cells.some((c) => c.kind === 'target' && [3, 5, 6, 7].includes(c.need))) withMix++;
    }
    expect(withMix).toBeGreaterThan(20);
  });

  it('scores by moves over par', () => {
    expect(puzzlePoints(3, 3)).toBe(100);
    expect(puzzlePoints(1, 3)).toBe(100);
    expect(puzzlePoints(5, 3)).toBe(90);
    expect(puzzlePoints(100, 3)).toBe(20);
  });
});
