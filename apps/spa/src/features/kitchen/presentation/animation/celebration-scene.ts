import { sparkleColors } from '../sparkle-colors';
import { sushiImages } from '../sushi-images';
import {
  createFountain,
  createRain,
  findSushiAt,
  isOnScreen,
  move,
  type Particle,
  type Point,
  type Spark,
  type Sushi,
  throwSushi,
} from './particles';
import { createStarSprites, createSushiSprites } from './sprites';

interface Grip {
  /** When the pointer last moved, in milliseconds */
  movedAt: number;
  sushi: Sushi;
  velocity: Point;
}

/** More pixels cost time and are not visible on something that moves */
const MAX_PIXEL_RATIO = 1.5;
/** After a slow frame, the animation slows down rather than jumps */
const MAX_FRAME_SECONDS = 0.05;
/** A pointer that stopped for longer drops the sushi instead of throwing it */
const STILL_AFTER_MS = 80;
const FADE_SECONDS = 0.5;
/** A click on these is for the kitchen, even when a sushi falls over them */
const CONTROLS = 'a, button, input, label';

/**
 * Rain of sushis and fountain of sparks, all drawn in a single canvas. The
 * sushis can be caught and thrown. Nothing runs when the screen is empty.
 */
export class CelebrationScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly sushiSprites = createSushiSprites(sushiImages);
  private readonly starSprites = createStarSprites(sparkleColors);
  private readonly grips = new Map<number, Grip>();
  private sushis: Sushi[] = [];
  private sparks: Spark[] = [];
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private frame = 0;
  private lastFrameAt = 0;
  /** Removes the listeners. Null when nothing runs */
  private running: AbortController | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.hidden = true;
  }

  /** Adds to what is already falling */
  launch(origin: Point): void {
    if (
      document.hidden ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    this.start();
    this.sushis.push(...createRain(this.width, this.sushiSprites.length));
    this.sparks.push(...createFountain(origin, this.starSprites.length));
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.running?.abort();
    this.running = null;
    this.grips.clear();
    this.sushis = [];
    this.sparks = [];
    this.canvas.hidden = true;
    document.body.style.cursor = '';
  }

  private start(): void {
    if (this.running) {
      return;
    }
    this.running = new AbortController();
    const { signal } = this.running;
    this.canvas.hidden = false;
    this.resize();

    window.addEventListener('resize', this.resize, { signal });
    globalThis.addEventListener('pointerdown', this.grab, { signal });
    globalThis.addEventListener('pointermove', this.drag, { signal });
    globalThis.addEventListener('pointerup', this.release, { signal });
    globalThis.addEventListener('pointercancel', this.release, { signal });
    // Holding a sushi neither selects the text nor scrolls the page
    globalThis.addEventListener('mousedown', this.keepStill, { signal });
    globalThis.addEventListener('touchstart', this.keepStill, {
      passive: false,
      signal,
    });

    this.lastFrameAt = performance.now();
    this.frame = requestAnimationFrame(this.update);
  }

  private readonly resize = (): void => {
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.pixelRatio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    this.canvas.width = this.width * this.pixelRatio;
    this.canvas.height = this.height * this.pixelRatio;
  };

  private readonly update = (time: number): void => {
    const seconds = Math.min(
      Math.max(time - this.lastFrameAt, 0) / 1000,
      MAX_FRAME_SECONDS,
    );
    this.lastFrameAt = time;

    for (const sushi of this.sushis) {
      if (sushi.heldBy === null) {
        move(sushi, seconds);
      }
    }
    for (const spark of this.sparks) {
      if (spark.delay <= 0) {
        spark.age += seconds;
      }
      move(spark, seconds);
    }
    this.sushis = this.sushis.filter((sushi) =>
      isOnScreen(sushi, this.width, this.height),
    );
    this.sparks = this.sparks.filter((spark) => spark.age < spark.lifetime);

    if (this.sushis.length === 0 && this.sparks.length === 0) {
      this.stop();

      return;
    }
    this.draw();
    this.frame = requestAnimationFrame(this.update);
  };

  private draw(): void {
    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const sushi of this.sushis) {
      this.drawParticle(context, sushi, this.sushiSprites[sushi.sprite]);
    }
    for (const spark of this.sparks) {
      context.globalAlpha = Math.min(
        1,
        Math.max(0, spark.lifetime - spark.age) / FADE_SECONDS,
      );
      this.drawParticle(context, spark, this.starSprites[spark.sprite]);
    }
  }

  private drawParticle(
    context: CanvasRenderingContext2D,
    { angle, delay, size, x, y }: Particle,
    sprite: HTMLCanvasElement,
  ): void {
    if (delay > 0) {
      return;
    }
    const cos = Math.cos(angle) * this.pixelRatio;
    const sin = Math.sin(angle) * this.pixelRatio;
    context.setTransform(
      cos,
      sin,
      -sin,
      cos,
      x * this.pixelRatio,
      y * this.pixelRatio,
    );
    context.drawImage(sprite, -size / 2, -size / 2, size, size);
  }

  private readonly grab = (event: PointerEvent): void => {
    if (event.target instanceof Element && event.target.closest(CONTROLS)) {
      return;
    }
    const sushi = findSushiAt(this.sushis, {
      x: event.clientX,
      y: event.clientY,
    });
    if (!sushi) {
      return;
    }
    sushi.heldBy = event.pointerId;
    // Drawn last: above the others
    this.sushis = [...this.sushis.filter((item) => item !== sushi), sushi];
    this.grips.set(event.pointerId, {
      movedAt: event.timeStamp,
      sushi,
      velocity: { x: 0, y: 0 },
    });
    document.body.style.cursor = 'grabbing';
  };

  private readonly drag = (event: PointerEvent): void => {
    const point = { x: event.clientX, y: event.clientY };
    const grip = this.grips.get(event.pointerId);
    if (!grip) {
      if (this.grips.size === 0) {
        document.body.style.cursor = findSushiAt(this.sushis, point)
          ? 'grab'
          : '';
      }

      return;
    }
    const { sushi, velocity } = grip;
    const seconds = Math.max(event.timeStamp - grip.movedAt, 1) / 1000;
    // Averaged with the previous moves: a single one is too irregular
    velocity.x = (velocity.x + (point.x - sushi.x) / seconds) / 2;
    velocity.y = (velocity.y + (point.y - sushi.y) / seconds) / 2;
    grip.movedAt = event.timeStamp;
    sushi.x = point.x;
    sushi.y = point.y;
  };

  private readonly release = (event: PointerEvent): void => {
    const grip = this.grips.get(event.pointerId);
    if (!grip) {
      return;
    }
    const isStill = event.timeStamp - grip.movedAt > STILL_AFTER_MS;
    throwSushi(grip.sushi, isStill ? { x: 0, y: 0 } : grip.velocity);
    this.grips.delete(event.pointerId);
    document.body.style.cursor = '';
  };

  private readonly keepStill = (event: Event): void => {
    if (this.grips.size > 0) {
      event.preventDefault();
    }
  };
}
