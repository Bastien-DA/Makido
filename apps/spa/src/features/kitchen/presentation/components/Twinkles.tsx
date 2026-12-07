import { type CSSProperties, useState } from 'react';

import { randomBetween } from '@/core/utils/random-between';

import { sparkleColors } from '../sparkle-colors';

const COUNT = 24;

function createTwinkle(index: number) {
  // From -1 to 1, one per slice of the width: always centered on the bar
  const side = ((index + randomBetween(0, 1)) / COUNT) * 2 - 1;
  const size = `${randomBetween(0.4, 0.9)}rem`;

  return {
    id: index,
    style: {
      '--x': `${side * 1.3}rem`,
      '--y': `${-randomBetween(0.5, 2.5) * (1 - 0.6 * Math.abs(side))}rem`,
      animationDelay: `${randomBetween(0, 1.4)}s`,
      color: sparkleColors[index % sparkleColors.length],
      height: size,
      width: size,
    } as CSSProperties,
  };
}

/** Sparkles rising from the level of the bar, all the time */
export function Twinkles() {
  const [twinkles] = useState(() =>
    Array.from({ length: COUNT }, (_, index) => createTwinkle(index)),
  );

  return twinkles.map(({ id, style }) => (
    <svg key={id} className="sparkle" style={style} viewBox="0 0 10 10">
      <path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" fill="currentColor" />
    </svg>
  ));
}
