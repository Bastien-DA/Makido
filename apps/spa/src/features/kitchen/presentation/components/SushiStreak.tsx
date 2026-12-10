import { type CSSProperties, useRef } from 'react';

import { Picture } from '@/shared/ui/Picture';

import { STREAK_GOAL } from '../../domain/kitchen-stats';
import { sushiImages } from '../sushi-images';
import { Celebration } from './Celebration';
import { Twinkles } from './Twinkles';

const slots = Array.from({ length: STREAK_GOAL }, (_, index) => ({
  image: sushiImages[index % sushiImages.length],
  position: index + 1,
}));

interface SushiStreakProps {
  streak: number;
}

/**
 * One sushi per fast command in a row. Vertical and filled from the bottom on a
 * large screen, horizontal on a narrow one.
 */
export function SushiStreak({ streak }: Readonly<SushiStreakProps>) {
  const barRef = useRef<HTMLDivElement>(null);
  const filled = Math.min(streak, STREAK_GOAL);
  const isFull = filled === STREAK_GOAL;
  const fill = { '--fill': `${(filled / STREAK_GOAL) * 100}%` };

  return (
    <aside className="relative z-10 flex items-center gap-3 lg:sticky lg:top-6 lg:h-[calc(100dvh-9rem)] lg:w-14 lg:shrink-0 lg:flex-col">
      <p className="text-center leading-tight">
        <span className="block text-3xl font-semibold tabular-nums">
          {streak}
        </span>
        <span className="text-xs text-muted">
          <span className="sr-only">commandes rapides </span>d’affilée
        </span>
      </p>
      <div
        ref={barRef}
        aria-hidden="true"
        className={`relative flex h-9 min-w-0 flex-1 rounded-full border-2 bg-panel lg:h-auto lg:min-h-0 lg:w-9 lg:flex-col-reverse ${isFull ? 'streak-full border-satsuma' : 'border-line'}`}
        style={fill as CSSProperties}
      >
        {/* Only the filling is clipped: the sushis are wider than the bar */}
        <div className="absolute inset-0 overflow-hidden rounded-full">
          <div className="absolute bottom-0 left-0 h-full w-(--fill) bg-linear-to-r from-brand-dark to-satsuma transition-all duration-700 motion-reduce:transition-none lg:h-(--fill) lg:w-full lg:bg-linear-to-t" />
        </div>
        {slots.map(({ image, position }) => (
          <div key={position} className="relative min-h-0 min-w-0 flex-1">
            {position <= filled && (
              <Picture
                alt=""
                className="sushi absolute! inset-0 lg:-inset-x-2 [&_svg]:size-7 [&_svg]:text-white"
                icon="sushi"
                src={image}
              />
            )}
          </div>
        ))}
        <div className="pointer-events-none absolute top-1/2 left-(--fill) transition-all duration-700 lg:top-auto lg:bottom-(--fill) lg:left-1/2">
          {filled > 0 && <Twinkles />}
        </div>
      </div>
      <Celebration barRef={barRef} streak={streak} />
    </aside>
  );
}
