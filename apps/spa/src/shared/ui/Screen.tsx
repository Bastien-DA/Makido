import type { ReactNode } from 'react';

import logo from '@brand/logos/logo-principal-makido.png';
import { Link } from 'react-router';

import { SakuraBranch, Waves } from './Decor';
import { Icon } from './Icon';

interface ScreenProps {
  backTo: string;
  children: ReactNode;
  /** Actions always visible at the bottom of the screen */
  footer: ReactNode;
  subtitle: string;
  title: string;
}

/** Frame shared by every step of the order: header, scrolling content, actions */
export function Screen({
  backTo,
  children,
  footer,
  subtitle,
  title,
}: Readonly<ScreenProps>) {
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(ellipse_at_top,#3a0b0e_0%,transparent_65%)]" />
      <SakuraBranch className="top-20 -left-16 -z-10 w-52 opacity-80 @xl:w-64" />
      <Waves side="right" className="bottom-0 -z-10 h-56 w-96" />
      <Waves side="left" className="bottom-0 -z-10 h-32 w-60" />

      <header className="relative flex flex-col items-center px-6 pt-5 pb-5 text-center">
        <Link
          aria-label="Retour"
          className="absolute top-6 left-6 grid size-14 place-items-center rounded-full border border-line bg-panel/80"
          to={backTo}
        >
          <Icon name="arrow-left" />
        </Link>
        <img alt="Makido" className="h-28 w-auto" src={logo} />
        <h1 className="mt-2 text-3xl font-semibold text-balance">{title}</h1>
        <p className="mt-1 text-lg text-muted">{subtitle}</p>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1 @xl:px-10">
        {children}
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-6 @xl:px-10">
        {footer}
      </footer>
    </div>
  );
}
