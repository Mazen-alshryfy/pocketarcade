import { describe, expect, it } from 'vitest';
import { featuredGame, games, getGame } from './index';

describe('game registry', () => {
  it('has unique, url-safe ids', () => {
    const ids = games.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id).toMatch(/^[a-z0-9-]+$/));
  });

  it('looks up games by id', () => {
    expect(getGame('snake')?.title).toBe('Snake');
    expect(getGame('nope')).toBeUndefined();
  });

  it('features a game deterministically per day', () => {
    const d = new Date(2026, 0, 1);
    expect(featuredGame(d).id).toBe(featuredGame(new Date(2026, 0, 1, 23)).id);
  });
});
