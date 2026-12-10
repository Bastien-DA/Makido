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

/** Wave pattern that fades out from the bottom corner it is placed in */
export function Waves({
  className = '',
  side,
}: Readonly<DecorProps & { side: 'left' | 'right' }>) {
  const maskImage = `radial-gradient(ellipse at bottom ${side}, #000 30%, transparent 70%)`;

  return (
    <div
      aria-hidden="true"
      className={`waves pointer-events-none absolute opacity-45 ${side === 'left' ? 'left-0' : 'right-0'} ${className}`}
      style={{ maskImage }}
    />
  );
}

/** The edge of the counter: waves along the bottom of every kiosk screen */
export function WaveCounter() {
  return (
    <div
      aria-hidden="true"
      className="waves pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-60 mask-t-from-0% opacity-35"
    />
  );
}

/** Red sun with brushed edges */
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
    </svg>
  );
}
