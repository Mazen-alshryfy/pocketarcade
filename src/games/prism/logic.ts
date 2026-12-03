/**
 * Prism rules (original daily light puzzle):
 * - Emitters on the grid edge fire red, green or blue beams.
 * - Mirrors are either "/" or "\" and can be flipped. Beams reflect off them.
 * - A target absorbs every beam that reaches it; the colours add up
 *   (R+G = yellow, R+B = magenta, G+B = cyan, R+G+B = white).
 * - A puzzle is solved when every target receives exactly its colour.
 */

export const RED = 1;
export const GREEN = 2;
export const BLUE = 4;

/** Directions: right, down, left, up. */
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;

export type Cell =
  | { kind: 'empty' }
  | { kind: 'emitter'; color: number; dir: number }
  | { kind: 'mirror'; slash: boolean }
  | { kind: 'target'; need: number };

export interface Puzzle {
  size: number;
  cells: Cell[];
  /** Solution orientation for every mirror cell (decoys included). */
  solution: Map<number, boolean>;
  /** Mirrors that must change from the scrambled start (an upper bound). */
  par: number;
}

export interface Beam {
  color: number;
  /** Polyline in cell units (cell centres are at x + 0.5). */
  points: { x: number; y: number }[];
}

export interface TraceResult {
  beams: Beam[];
  arrivals: Map<number, number>;
}

export const COLOR_LETTER: Record<number, string> = { 1: 'R', 2: 'G', 4: 'B', 3: 'Y', 5: 'M', 6: 'C', 7: 'W' };
export const COLOR_NAME: Record<number, string> = {
  1: 'red',
  2: 'green',
  4: 'blue',
  3: 'yellow',
  5: 'magenta',
  6: 'cyan',
  7: 'white',
};

/** "/" maps (dx,dy) -> (-dy,-dx); "\" maps (dx,dy) -> (dy,dx). */
export function reflect(dir: number, slash: boolean): number {
  const dx = DX[dir]!;
  const dy = DY[dir]!;
  const nx = slash ? -dy : dy;
  const ny = slash ? -dx : dx;
  return DX.findIndex((x, i) => x === nx && DY[i] === ny);
}

export function trace(p: Puzzle): TraceResult {
  const beams: Beam[] = [];
  const arrivals = new Map<number, number>();
  p.cells.forEach((cell, idx) => {
    if (cell.kind !== 'emitter') return;
    let x = idx % p.size;
    let y = Math.floor(idx / p.size);
    let dir = cell.dir;
    const points = [{ x: x + 0.5, y: y + 0.5 }];
    const seen = new Set<number>();
    for (;;) {
      const nx = x + DX[dir]!;
      const ny = y + DY[dir]!;
      if (nx < 0 || ny < 0 || nx >= p.size || ny >= p.size) {
        points.push({ x: x + 0.5 + DX[dir]! * 0.5, y: y + 0.5 + DY[dir]! * 0.5 });
        break;
      }
      x = nx;
      y = ny;
      const i = y * p.size + x;
      const c = p.cells[i]!;
      const key = i * 4 + dir;
      if (seen.has(key)) break; // closed loop
      seen.add(key);
      if (c.kind === 'mirror') {
        points.push({ x: x + 0.5, y: y + 0.5 });
        dir = reflect(dir, c.slash);
      } else if (c.kind === 'target') {
        points.push({ x: x + 0.5, y: y + 0.5 });
        arrivals.set(i, (arrivals.get(i) ?? 0) | cell.color);
        break;
      } else if (c.kind === 'emitter') {
        points.push({ x: x + 0.5 - DX[dir]! * 0.5, y: y + 0.5 - DY[dir]! * 0.5 });
        break;
      }
    }
    beams.push({ color: cell.color, points });
  });
  return { beams, arrivals };
}

export function isSolved(p: Puzzle, result: TraceResult = trace(p)): boolean {
  return p.cells.every((c, i) => c.kind !== 'target' || result.arrivals.get(i) === c.need);
}

export function toggleMirror(p: Puzzle, idx: number): boolean {
  const c = p.cells[idx];
  if (c?.kind !== 'mirror') return false;
  c.slash = !c.slash;
  return true;
}

// ---------------------------------------------------------------------------
// Generation: build a solved board by walking beams, then scramble mirrors.
// ---------------------------------------------------------------------------

export interface PuzzleSpec {
  size: number;
  emitters: number;
  /** Try to make two beams share one target (colour mixing). */
  merge: boolean;
  decoys: number;
}

export const DAILY_SPECS: PuzzleSpec[] = [
  { size: 5, emitters: 2, merge: false, decoys: 1 },
  { size: 6, emitters: 2, merge: false, decoys: 2 },
  { size: 6, emitters: 3, merge: true, decoys: 2 },
  { size: 7, emitters: 3, merge: true, decoys: 3 },
  { size: 7, emitters: 3, merge: true, decoys: 4 },
];

function shuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

const randInt = (rng: () => number, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

function tryBuild(spec: PuzzleSpec, rng: () => number, requireMerge: boolean): Puzzle | null {
  const { size } = spec;
  const cells: Cell[] = Array.from({ length: size * size }, () => ({ kind: 'empty' }) as Cell);
  const solution = new Map<number, boolean>();
  const pathCells = new Set<number>(); // cells beams pass through; must stay empty
  const targets: number[] = [];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size;
  const idx = (x: number, y: number) => y * size + x;
  const free = (i: number) => cells[i]!.kind === 'empty' && !pathCells.has(i);
  let merged = false;

  const colors = shuffle([RED, GREEN, BLUE], rng).slice(0, spec.emitters);
  for (let e = 0; e < colors.length; e++) {
    // Emitter on a non-corner edge cell, facing inward.
    const side = randInt(rng, 0, 3);
    const t = randInt(rng, 1, size - 2);
    const [ex, ey, dir0] =
      side === 0 ? [0, t, 0] : side === 1 ? [t, 0, 1] : side === 2 ? [size - 1, t, 2] : [t, size - 1, 3];
    const ei = idx(ex, ey);
    if (cells[ei]!.kind !== 'empty' || pathCells.has(ei)) return null;
    cells[ei] = { kind: 'emitter', color: colors[e]!, dir: dir0 };

    let x = ex;
    let y = ey;
    let dir = dir0;
    const walked: number[] = [];
    const step = (): boolean => {
      x += DX[dir]!;
      y += DY[dir]!;
      if (!inside(x, y)) return false;
      const i = idx(x, y);
      if (cells[i]!.kind !== 'empty') return false;
      walked.push(i);
      return true;
    };
    const commit = () => walked.splice(0).forEach((i) => pathCells.add(i));

    // Straight runs separated by mirror turns.
    const turns = randInt(rng, 1, 3);
    for (let k = 0; k < turns; k++) {
      const run = randInt(rng, 1, 3);
      for (let r = 0; r < run; r++) if (!step()) return null;
      const here = walked.pop()!; // the turn cell holds a mirror, not a path
      if (!free(here)) return null;
      const turnRight = rng() < 0.5;
      const newDir = (dir + (turnRight ? 1 : 3)) % 4;
      const slash = reflect(dir, true) === newDir;
      cells[here] = { kind: 'mirror', slash };
      solution.set(here, slash);
      dir = newDir;
      commit();
    }

    // Final run: end at a new target, or merge into an existing one.
    const wantMerge = spec.merge && !merged && targets.length > 0 && e === colors.length - 1;
    const run = randInt(rng, 1, 3);
    let ended = false;
    for (let r = 0; r < 4 && !ended; r++) {
      if (!step()) return null;
      const here = idx(x, y);
      if (wantMerge) {
        // Can we see an existing target straight ahead, or after one more turn here?
        for (const turn of [0, 1, 3]) {
          const d = (dir + turn) % 4;
          let cx = x;
          let cy = y;
          let hit = -1;
          for (;;) {
            cx += DX[d]!;
            cy += DY[d]!;
            if (!inside(cx, cy)) break;
            const ci = idx(cx, cy);
            if (cells[ci]!.kind === 'target' && targets.includes(ci)) {
              hit = ci;
              break;
            }
            if (cells[ci]!.kind !== 'empty') break;
          }
          if (hit < 0) continue;
          if (turn !== 0) {
            if (!free(here)) continue;
            walked.pop();
            const slash = reflect(dir, true) === d;
            cells[here] = { kind: 'mirror', slash };
            solution.set(here, slash);
          }
          // Mark the run into the target as path.
          let px = x;
          let py = y;
          for (;;) {
            px += DX[d]!;
            py += DY[d]!;
            const pi = idx(px, py);
            if (pi === hit) break;
            walked.push(pi);
          }
          commit();
          merged = true;
          ended = true;
          break;
        }
      }
      if (!ended && r + 1 >= run && free(here)) {
        walked.pop();
        cells[here] = { kind: 'target', need: 0 };
        targets.push(here);
        commit();
        ended = true;
      }
    }
    if (!ended) return null;
  }
  if (requireMerge && spec.merge && !merged) return null;

  // Decoy mirrors off every solution path.
  const empties = shuffle(
    cells.map((_, i) => i).filter((i) => free(i)),
    rng,
  );
  for (let d = 0; d < spec.decoys && d < empties.length; d++) {
    const i = empties[d]!;
    const slash = rng() < 0.5;
    cells[i] = { kind: 'mirror', slash };
    solution.set(i, slash);
  }

  const puzzle: Puzzle = { size, cells, solution, par: 0 };
  const solved = trace(puzzle);
  for (const ti of targets) {
    const got = solved.arrivals.get(ti) ?? 0;
    if (!got) return null;
    (cells[ti] as { kind: 'target'; need: number }).need = got;
  }
  if (!isSolved(puzzle)) return null;

  // Scramble: flip enough path mirrors that the board starts unsolved.
  const pathMirrors = [...solution.keys()].filter((i) => !empties.slice(0, spec.decoys).includes(i));
  if (pathMirrors.length < 2) return null;
  const minFlips = Math.max(2, Math.ceil(pathMirrors.length / 2));
  for (let attempt = 0; attempt < 20; attempt++) {
    pathMirrors.forEach((i) => ((cells[i] as { slash: boolean }).slash = solution.get(i)!));
    let flips = 0;
    for (const i of shuffle([...pathMirrors], rng)) {
      if (flips < minFlips || rng() < 0.3) {
        toggleMirror(puzzle, i);
        flips++;
      }
    }
    for (let d = 0; d < spec.decoys && d < empties.length; d++) {
      if (rng() < 0.5) toggleMirror(puzzle, empties[d]!);
    }
    if (!isSolved(puzzle)) {
      puzzle.par = flips;
      return puzzle;
    }
  }
  return null;
}

export function generatePuzzle(spec: PuzzleSpec, rng: () => number): Puzzle {
  for (let i = 0; i < 400; i++) {
    const p = tryBuild(spec, rng, i < 250);
    if (p) return p;
  }
  // Extremely unlikely; fall back to a smaller, simpler spec.
  return generatePuzzle({ ...spec, merge: false, emitters: 2, decoys: 0 }, rng);
}

export function puzzlePoints(moves: number, par: number): number {
  return Math.max(20, 100 - 5 * Math.max(0, moves - par));
}
