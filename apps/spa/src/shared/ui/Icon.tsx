import type { ReactNode } from 'react';

const icons = {
  'arrow-left': <path d="M20 12H4m7-7-7 7 7 7" />,
  'arrow-right': <path d="M4 12h16m-7-7 7 7-7 7" />,
  bag: <path d="M5 8h14l1 13H4L5 8Zm4 3V6a3 3 0 0 1 6 0v5" />,
  burger: (
    <path d="M3 10c0-4 4-6 9-6s9 2 9 6H3Zm0 4c2 0 2 1.5 4.5 1.5S10 14 12 14s2 1.5 4.5 1.5S19 14 21 14M4 18h16v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1Z" />
  ),
  card: <path d="M2 5h20v14H2V5Zm0 5h20M6 15h4" />,
  cart: (
    <path d="M2 3h3l3 12h11l2-8H6m3 12.5a1.5 1.5 0 1 0 0 .01m9-.01a1.5 1.5 0 1 0 0 .01" />
  ),
  cash: (
    <path d="M2 6h20v12H2V6Zm10 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM5.5 9v.01M18.5 15v.01" />
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  dessert: (
    <path d="M2 17c0-5 2.5-8 6.5-8s6.5 3 6.5 8H2Zm9-7.5C12 7 14 6 16 6c4 0 6 3.500 6 8 0 2-1 3-3 3h-4" />
  ),
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 21h16" />,
  drink: <path d="M5 8h14l-2 13H7L5 8Zm7 0 1.500-6H17M6 13h12" />,
  home: <path d="m3 11 9-8 9 8M5 9.500V21h5v-6h4v6h5V9.500" />,
  menu: (
    <path d="M2 12c0-3 3-5 6-5s6 2 6 5H2Zm0 3h12m-11 3h10v2H3v-2Zm13-8h6l-1 10h-4M18 10l1-6h2" />
  ),
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  sauce: <path d="M9 8h6l2 4v9H7v-9l2-4Zm1 0 2-6 2 6M7 14h10" />,
  side: <path d="M4 11h16l-2 10H6L4 11Zm3 0L6 4h3v7m1 0V2h4v9m1 0V4h3l-1 7" />,
  sushi: (
    <path d="M3 12c0-4 4-6 9-6s9 2 9 6-18 4-18 0Zm1.500 2.500V17c0 1.500 1.500 2 3 2h9c1.500 0 3-.5 3-2v-2.500M9 6.500l-2 4m7-4.500-2 5m6.500-3.500-2 3.500" />
  ),
  table: <path d="M3 8h18M6 8v12m12-12v12M2 12v8m0-4h4m16-4v8m0-4h-4" />,
  trash: <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

interface IconProps {
  className?: string;
  name: IconName;
}

/** Decorative: the text next to it, or the label of its button, carries the meaning */
export function Icon({ className = 'size-6', name }: Readonly<IconProps>) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {icons[name]}
    </svg>
  );
}
