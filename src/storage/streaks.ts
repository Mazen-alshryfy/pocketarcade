import { readJSON, writeJSON } from './safeStorage';

/**
 * Daily streaks, stored only on this device.
 * A streak counts consecutive local calendar days with at least one finished run.
 */
export interface Streak {
  count: number;
  best: number;
  /** Local date key (YYYY-MM-DD) of the last counted day. */
  last: string | null;
}

const EMPTY: Streak = { count: 0, best: 0, last: null };
const KEY = 'streaks';

export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

/** Whole days from key a to key b (calendar days, DST-safe). */
export function daysBetween(a: string, b: string): number {
  const toUTC = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

/** Pure streak transition for a play on `today`. */
export function nextStreak(prev: Streak, today: string): Streak {
  if (prev.last === today) return prev;
  const continues = prev.last !== null && daysBetween(prev.last, today) === 1;
  const count = continues ? prev.count + 1 : 1;
  return { count, best: Math.max(prev.best, count), last: today };
}

/** The streak as it stands on `today` (0 if the last play was before yesterday). */
export function currentStreak(s: Streak, today: string): Streak {
  if (s.last === null) return s;
  return daysBetween(s.last, today) <= 1 ? s : { ...s, count: 0 };
}

function readAll(): Record<string, Streak> {
  const v = readJSON<Record<string, Streak>>(KEY, {});
  return v && typeof v === 'object' ? v : {};
}

export function getStreak(name: string, date = new Date()): Streak {
  return currentStreak(readAll()[name] ?? EMPTY, dayKey(date));
}

export function recordDay(name: string, date = new Date()): Streak {
  const all = readAll();
  const next = nextStreak(all[name] ?? EMPTY, dayKey(date));
  all[name] = next;
  writeJSON(KEY, all);
  return next;
}

export function playedToday(name: string, date = new Date()): boolean {
  return (readAll()[name]?.last ?? null) === dayKey(date);
}
