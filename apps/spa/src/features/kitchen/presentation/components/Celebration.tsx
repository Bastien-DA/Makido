import { type RefObject, useEffect, useRef } from 'react';

import { STREAK_GOAL } from '../../domain/kitchen-stats';
import { CelebrationScene } from '../animation/celebration-scene';

interface CelebrationProps {
  barRef: RefObject<HTMLElement | null>;
  streak: number;
}

/** Plays for each command that extends a full streak, not when the page opens */
export function Celebration({ barRef, streak }: Readonly<CelebrationProps>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CelebrationScene>(null);
  const previousStreak = useRef(streak);

  useEffect(() => {
    if (!canvasRef.current) {
      return;
    }
    const scene = new CelebrationScene(canvasRef.current);
    sceneRef.current = scene;

    return () => {
      scene.stop();
    };
  }, []);

  useEffect(() => {
    const isLonger = streak > previousStreak.current;
    previousStreak.current = streak;
    if (isLonger && streak >= STREAK_GOAL && barRef.current) {
      const bar = barRef.current.getBoundingClientRect();
      const isVertical = bar.height > bar.width;
      // The end of the bar
      sceneRef.current?.launch({
        x: isVertical ? bar.left + bar.width / 2 : bar.right,
        y: isVertical ? bar.top : bar.top + bar.height / 2,
      });
    }
  }, [barRef, streak]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 size-full"
    />
  );
}
