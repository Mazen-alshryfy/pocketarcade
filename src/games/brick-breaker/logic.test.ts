import { describe, expect, it } from 'vitest';
import { BALL_R, buildBricks, createBrickState, launch, PADDLE_Y, stepBricks, W } from './logic';

const DT = 1 / 120;

describe('brick breaker logic', () => {
  it('keeps the ball on the paddle until launched', () => {
    const s = createBrickState();
    s.target = 100;
    stepBricks(s, DT);
    expect(s.ball.x).toBe(s.paddleX);
    expect(s.ball.vy).toBe(0);
    launch(s);
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('clamps the paddle inside the playfield', () => {
    const s = createBrickState();
    s.target = -500;
    stepBricks(s, DT);
    expect(s.paddleX).toBe(s.paddleW / 2);
    s.target = 5000;
    stepBricks(s, DT);
    expect(s.paddleX).toBe(W - s.paddleW / 2);
  });

  it('breaks a brick and scores', () => {
    const s = createBrickState();
    const br = s.bricks[s.bricks.length - 1]!;
    const before = s.bricks.length;
    s.stuck = false;
    s.ball = { x: br.x + br.w / 2, y: br.y + br.h + BALL_R + 2, vx: 0, vy: -300 };
    for (let i = 0; i < 20; i++) stepBricks(s, DT);
    expect(s.bricks.length).toBe(before - 1);
    expect(s.score).toBeGreaterThan(0);
    expect(s.ball.vy).toBeGreaterThan(0);
  });

  it('bounces off the paddle upwards', () => {
    const s = createBrickState();
    s.bricks = buildBricks(1);
    s.stuck = false;
    s.ball = { x: s.paddleX, y: PADDLE_Y - 30, vx: 0, vy: 300 };
    let events: string[] = [];
    for (let i = 0; i < 30 && !events.includes('paddle'); i++) events = stepBricks(s, DT);
    expect(events).toContain('paddle');
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('loses a life when the ball falls, then ends the game', () => {
    const s = createBrickState();
    s.lives = 1;
    s.stuck = false;
    s.paddleX = 50;
    s.target = 50;
    s.ball = { x: 400, y: 630, vx: 0, vy: 400 };
    let events: string[] = [];
    for (let i = 0; i < 60 && !events.includes('over'); i++) events = stepBricks(s, DT);
    expect(events).toContain('over');
    expect(s.over).toBe(true);
  });

  it('advances the level when all bricks are cleared', () => {
    const s = createBrickState();
    s.bricks = [];
    s.stuck = false;
    s.ball.vy = -100;
    const events = stepBricks(s, DT);
    expect(events).toContain('level');
    expect(s.level).toBe(2);
    expect(s.bricks.length).toBeGreaterThan(0);
    expect(s.stuck).toBe(true);
  });
});
