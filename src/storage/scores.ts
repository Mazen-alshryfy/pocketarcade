import { readJSON, writeJSON } from './safeStorage';

type Scores = Record<string, number>;
const KEY = 'scores';

export function getBestScore(gameId: string): number {
  return readJSON<Scores>(KEY, {})[gameId] ?? 0;
}

/** Record a score; returns true if it is a new best. */
export function submitScore(gameId: string, score: number): boolean {
  const scores = readJSON<Scores>(KEY, {});
  if (score <= (scores[gameId] ?? 0)) return false;
  scores[gameId] = score;
  writeJSON(KEY, scores);
  return true;
}
