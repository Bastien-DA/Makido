import { describe, expect, it } from 'vitest';

import {
  createFountain,
  createRain,
  findSushiAt,
  isOnScreen,
  move,
  type Sushi,
  throwSushi,
} from './particles';

function sushi(details: Partial<Sushi> = {}): Sushi {
  return {
    angle: 0,
    delay: 0,
    gravity: 100,
    heldBy: null,
    size: 50,
    spin: 0,
    sprite: 0,
    vx: 0,
    vy: 0,
    x: 100,
    y: 100,
    ...details,
  };
}

describe('particles', () => {
  it('spreads the rain over the whole width', () => {
    const xs = createRain(900, 8).map(({ x }) => x);

    for (const third of [0, 300, 600]) {
      expect(xs.filter((x) => x >= third && x < third + 300)).toHaveLength(15);
    }
  });

  it('centers the fountain', () => {
    const sparks = createFountain({ x: 50, y: 50 }, 4);
    const total = sparks.reduce((sum, { vx }) => sum + vx, 0);

    expect(Math.abs(total / sparks.length)).toBeLessThan(1);
  });

  it('waits for its delay, then falls', () => {
    const falling = sushi({ delay: 1 });
    move(falling, 1);
    expect(falling.y).toBe(100);
    move(falling, 1);
    expect(falling.y).toBe(200);
  });

  it('catches the sushi on top, unless it is already held', () => {
    const below = sushi();
    const above = sushi();

    expect(findSushiAt([below, above], { x: 110, y: 100 })).toBe(above);
    above.heldBy = 1;
    expect(findSushiAt([below, above], { x: 110, y: 100 })).toBe(below);
    expect(findSushiAt([below], { x: 200, y: 100 })).toBeUndefined();
  });

  it('throws a sushi, which comes back when thrown upwards', () => {
    const thrown = sushi({ heldBy: 1 });
    throwSushi(thrown, { x: 0, y: -2000 });
    move(thrown, 0.5);

    expect(thrown.heldBy).toBeNull();
    expect(thrown.y).toBeLessThan(0);
    expect(isOnScreen(thrown, 900, 600)).toBe(true);
    expect(isOnScreen(sushi({ x: 1000 }), 900, 600)).toBe(false);
  });
});
