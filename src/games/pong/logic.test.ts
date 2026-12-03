import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BALL_R, createPongState, H, PADDLE_W, PLAYER_Y, POINTS_TO_WIN_SET, stepPong, W } from './logic';

const DT = 1 / 120;

describe('pong logic', () => {
  it('serves after a short delay', () => {
    const rng = createRng(1);
    const s = createPongState(rng);
    expect(s.ball.vy).toBe(0);
    for (let i = 0; i < 120; i++) stepPong(s, DT, rng);
    expect(s.ball.vy).not.toBe(0);
  });

  it('player paddle deflects the ball upward', () => {
    const rng = createRng(2);
    const s = createPongState(rng);
    s.serveTimer = 0;
    s.ball = { x: s.player, y: PLAYER_Y - 20, vx: 0, vy: 300 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPong(s, DT, rng));
    expect(events).toContain('paddle');
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('awards the CPU a point when the player misses', () => {
    const rng = createRng(3);
    const s = createPongState(rng);
    s.serveTimer = 0;
    s.player = PADDLE_W / 2;
    s.target = PADDLE_W / 2;
    s.ball = { x: W - 20, y: H - 10, vx: 0, vy: 400 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPong(s, DT, rng));
    expect(events).toContain('cpu-point');
    expect(s.cpuPoints).toBe(1);
  });

  it('awards the player a point past the CPU and advances sets', () => {
    const rng = createRng(4);
    const s = createPongState(rng);
    s.playerPoints = POINTS_TO_WIN_SET - 1;
    s.serveTimer = 0;
    s.cpu = W - PADDLE_W / 2;
    s.ball = { x: 20, y: BALL_R, vx: 0, vy: -400 };
    const events = [];
    for (let i = 0; i < 10; i++) events.push(...stepPong(s, DT, rng));
    expect(events).toContain('player-point');
    expect(events).toContain('set');
    expect(s.set).toBe(2);
    expect(s.totalPoints).toBe(1);
    expect(s.playerPoints).toBe(0);
  });

  it('ends the game when the CPU wins a set', () => {
    const rng = createRng(5);
    const s = createPongState(rng);
    s.cpuPoints = POINTS_TO_WIN_SET - 1;
    s.serveTimer = 0;
    s.player = PADDLE_W / 2;
    s.target = PADDLE_W / 2;
    s.ball = { x: W - 20, y: H - 10, vx: 0, vy: 400 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPong(s, DT, rng));
    expect(events).toContain('over');
    expect(s.over).toBe(true);
  });
});
