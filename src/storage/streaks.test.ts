import { beforeEach, describe, expect, it } from 'vitest';
import { initStorage, type KeyValueStore } from './safeStorage';
import { currentStreak, dayKey, daysBetween, getStreak, nextStreak, playedToday, recordDay } from './streaks';

function memory(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe('streaks', () => {
  beforeEach(() => initStorage(memory()));

  it('formats local day keys', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('counts calendar days across month, year and DST boundaries', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
  });

  it('extends on consecutive days, ignores repeats, resets after a gap', () => {
    let s = nextStreak({ count: 0, best: 0, last: null }, '2026-12-01');
    expect(s.count).toBe(1);
    s = nextStreak(s, '2026-12-01');
    expect(s.count).toBe(1);
    s = nextStreak(s, '2026-12-02');
    s = nextStreak(s, '2026-12-03');
    expect(s).toEqual({ count: 3, best: 3, last: '2026-12-03' });
    s = nextStreak(s, '2026-12-06');
    expect(s).toEqual({ count: 1, best: 3, last: '2026-12-06' });
  });

  it('shows a broken streak as 0 but keeps the best', () => {
    const s = { count: 4, best: 6, last: '2026-12-01' };
    expect(currentStreak(s, '2026-12-02').count).toBe(4); // still alive today
    expect(currentStreak(s, '2026-12-03')).toEqual({ count: 0, best: 6, last: '2026-12-01' });
  });

  it('persists per name', () => {
    recordDay('play', new Date(2026, 11, 3));
    recordDay('play', new Date(2026, 11, 4));
    recordDay('game:prism', new Date(2026, 11, 4));
    expect(getStreak('play', new Date(2026, 11, 4)).count).toBe(2);
    expect(getStreak('game:prism', new Date(2026, 11, 4)).count).toBe(1);
    expect(playedToday('play', new Date(2026, 11, 4))).toBe(true);
    expect(playedToday('play', new Date(2026, 11, 5))).toBe(false);
  });
});
