import type { ReactNode } from 'react';

import logo from '@brand/logos/logo-principal-makido.png';

import { SakuraBranch, WaveCounter } from './Decor';

interface ScreenProps {
  children: ReactNode;
  /** Actions always visible at the bottom of the screen, within reach */
  footer: ReactNode;
  subtitle: string;
  title: string;
}

/** Frame shared by every step of the order: header, scrolling content, actions */
export function Screen({
  children,
  footer,
  subtitle,
  title,
}: Readonly<ScreenProps>) {
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      <SakuraBranch className="-top-4 -left-6 -z-10 w-32 @xl:w-44" />
      <WaveCounter />

      <header className="flex flex-col items-center px-5 pt-6 pb-6 text-center @xl:px-8">
        <img alt="Makido" className="h-24 w-auto" src={logo} />
        <h1 className="mt-4 text-3xl font-medium text-balance">{title}</h1>
        <p className="mt-1 text-lg text-muted">{subtitle}</p>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1 @xl:px-8">
        {children}
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-6 @xl:px-8 @xl:pb-8">
        {footer}
      </footer>
    </div>
  );
}
