import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { createSnakeState, placeFood, POINTS_PER_FOOD, queueDirection, stepSnake } from './logic';

describe('snake logic', () => {
  it('starts with three segments moving right', () => {
    const s = createSnakeState(10, 10, createRng(1));
    expect(s.snake).toHaveLength(3);
    expect(s.dir).toBe('right');
    expect(s.alive).toBe(true);
  });

  it('ignores reversing direction', () => {
    const s = createSnakeState(10, 10, createRng(1));
    queueDirection(s, 'left');
    expect(s.queue).toEqual([]);
    queueDirection(s, 'up');
    queueDirection(s, 'down'); // reverse of queued 'up'
    expect(s.queue).toEqual(['up']);
  });

  it('eats food, grows and scores', () => {
    const rng = createRng(2);
    const s = createSnakeState(10, 10, rng);
    const head = s.snake[0]!;
    s.food = { x: head.x + 1, y: head.y };
    expect(stepSnake(s, rng)).toBe('ate');
    expect(s.score).toBe(POINTS_PER_FOOD);
    stepSnake(s, rng);
    expect(s.snake).toHaveLength(4);
  });

  it('dies on hitting a wall', () => {
    const rng = createRng(3);
    const s = createSnakeState(6, 6, rng);
    s.food = { x: 0, y: 0 };
    let ev = 'moved';
    for (let i = 0; i < 10 && ev !== 'died'; i++) ev = stepSnake(s, rng);
    expect(ev).toBe('died');
    expect(s.alive).toBe(false);
  });

  it('dies on hitting itself', () => {
    const rng = createRng(4);
    const s = createSnakeState(10, 10, rng);
    s.snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
      { x: 6, y: 6 },
    ];
    s.food = { x: 0, y: 0 };
    s.dir = 'up';
    queueDirection(s, 'left');
    stepSnake(s, rng); // moves to (4,5)? no: head (5,5) -> left -> (4,5) which is body
    expect(s.alive).toBe(false);
  });

  it('never places food on the snake', () => {
    const rng = createRng(5);
    const s = createSnakeState(4, 1, rng);
    s.snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ];
    expect(placeFood(s, rng)).toEqual({ x: 3, y: 0 });
  });
});
