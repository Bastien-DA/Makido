import { randomBetween } from '@/core/utils/random-between';

export interface Point {
  x: number;
  y: number;
}

/** Distances in pixels, times in seconds, angles in radians */
export interface Particle extends Point {
  angle: number;
  /** Before it appears */
  delay: number;
  gravity: number;
  /** Which picture to draw */
  sprite: number;
  size: number;
  spin: number;
  vx: number;
  vy: number;
}

export interface Sushi extends Particle {
  /** Pointer that holds it: several fingers can each hold one */
  heldBy: null | number;
}

export interface Spark extends Particle {
  age: number;
  lifetime: number;
}

const SUSHI_COUNT = 45;
const SPARK_COUNT = 300;
const THROWN_GRAVITY = 900;
/** Around a sushi, to catch it more easily */
const GRAB_MARGIN = 8;

/** One sushi per slice of the screen: the whole width is covered */
export function createRain(width: number, spriteCount: number): Sushi[] {
  return Array.from({ length: SUSHI_COUNT }, (_, index) => {
    const size = randomBetween(40, 80);

    return {
      angle: randomBetween(0, Math.PI * 2),
      delay: randomBetween(0, 2.5),
      gravity: 160,
      heldBy: null,
      size,
      spin: randomBetween(-3, 3),
      sprite: index % spriteCount,
      vx: randomBetween(-15, 15),
      vy: randomBetween(60, 140),
      x: ((index + randomBetween(0, 1)) / SUSHI_COUNT) * width,
      y: -size,
    };
  });
}

/** Narrow fountain, always centered on its origin and higher in the middle */
export function createFountain(origin: Point, spriteCount: number): Spark[] {
  return Array.from({ length: SPARK_COUNT }, (_, index) => {
    const side = ((index + randomBetween(0, 1)) / SPARK_COUNT) * 2 - 1;

    return {
      age: 0,
      angle: randomBetween(0, Math.PI),
      delay: randomBetween(0, 4.5),
      gravity: 500,
      lifetime: randomBetween(1, 1.7),
      size: randomBetween(8, 19),
      spin: randomBetween(-4, 4),
      sprite: index % spriteCount,
      vx: side * 30,
      vy: -randomBetween(120, 360) * (1 - 0.4 * Math.abs(side)),
      x: origin.x,
      y: origin.y,
    };
  });
}

/** Moves a particle, in place: there are hundreds of them 60 times a second */
export function move(particle: Particle, seconds: number): void {
  if (particle.delay > 0) {
    particle.delay -= seconds;

    return;
  }
  particle.vy += particle.gravity * seconds;
  particle.x += particle.vx * seconds;
  particle.y += particle.vy * seconds;
  particle.angle += particle.spin * seconds;
}

/** A sushi thrown upwards comes back, one that left by another side does not */
export function isOnScreen(sushi: Sushi, width: number, height: number) {
  return (
    sushi.heldBy !== null ||
    (sushi.y < height + sushi.size &&
      sushi.x > -sushi.size &&
      sushi.x < width + sushi.size)
  );
}

/** The last sushi drawn is on top of the others */
export function findSushiAt(sushis: Sushi[], point: Point): Sushi | undefined {
  return sushis.findLast(
    (sushi) =>
      sushi.delay <= 0 &&
      sushi.heldBy === null &&
      Math.hypot(sushi.x - point.x, sushi.y - point.y) <=
        sushi.size / 2 + GRAB_MARGIN,
  );
}

export function throwSushi(sushi: Sushi, velocity: Point): void {
  sushi.heldBy = null;
  sushi.gravity = THROWN_GRAVITY;
  sushi.vx = velocity.x;
  sushi.vy = velocity.y;
  sushi.spin = velocity.x / 100;
}
