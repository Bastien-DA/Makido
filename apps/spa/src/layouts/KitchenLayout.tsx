import { Outlet } from 'react-router';

import { Waves } from '@/shared/ui/Decor';

export function KitchenLayout() {
  return (
    <div className="makido relative isolate min-h-dvh overflow-x-clip bg-onyx font-sans text-cream">
      {/* Fixed: the waves stay at the bottom of the screen when the list scrolls */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <Waves side="right" className="bottom-0 h-72 w-[min(40rem,80%)]" />
        <Waves side="left" className="bottom-0 h-48 w-[min(28rem,60%)]" />
      </div>
      <Outlet />
    </div>
  );
}
