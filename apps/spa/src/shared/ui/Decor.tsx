import sakura from '@brand/motifs/branche-sakura.png';

interface DecorProps {
  className?: string;
}

export function SakuraBranch({ className = '' }: Readonly<DecorProps>) {
  return (
    <img
      alt=""
      className={`pointer-events-none absolute ${className}`}
      src={sakura}
    />
  );
}

/**
 * Wave pattern that fades out from the bottom corner it is placed in, or from
 * the middle of the side when it floats above other content.
 */
export function Waves({
  className = '',
  floating = false,
  side,
}: Readonly<DecorProps & { floating?: boolean; side: 'left' | 'right' }>) {
  const origin = floating ? side : `bottom ${side}`;
  const maskImage = `radial-gradient(ellipse at ${origin}, #000 30%, transparent 70%)`;

  return (
    <div
      aria-hidden="true"
      className={`waves pointer-events-none absolute opacity-45 ${side === 'left' ? 'left-0' : 'right-0'} ${className}`}
      style={{ maskImage }}
    />
  );
}

/** Red sun with brushed edges, and the torii standing in front of it */
export function Sunrise({ className = '' }: Readonly<DecorProps>) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
      viewBox="0 0 400 400"
    >
      <defs>
        <radialGradient id="sun" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ff3030" />
          <stop offset="100%" stopColor="#c90d18" />
        </radialGradient>
        <filter id="brush" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            baseFrequency="0.02 0.06"
            numOctaves="3"
            seed="4"
            type="fractalNoise"
          />
          <feDisplacementMap in="SourceGraphic" scale="16" />
        </filter>
      </defs>
      <g filter="url(#brush)">
        <circle cx="200" cy="200" fill="url(#sun)" r="158" />
        <circle
          cx="200"
          cy="200"
          fill="none"
          r="172"
          stroke="#d3121d"
          strokeDasharray="420 130 260 271"
          strokeWidth="5"
        />
      </g>
      <g fill="#170607">
        <path d="M222 82c50 16 110 10 172-26l-8 34c-50 22-104 26-156 14z" />
        <path d="M244 136h136v16H244z" />
        <path d="M264 100h18l-6 240h-22zM344 96h18l10 244h-22zM304 106h16v34h-16z" />
      </g>
    </svg>
  );
}
