import { Outlet } from 'react-router';

import { CartProvider } from '@/features/cart/presentation/CartContext';
import { AvailabilityProvider } from '@/features/catalog/presentation/AvailabilityContext';

export function KioskLayout() {
  return (
    <div className="makido kiosk bg-onyx font-sans text-cream">
      <div className="@container relative mx-auto h-dvh w-full max-w-3xl">
        <AvailabilityProvider>
          <CartProvider>
            <Outlet />
          </CartProvider>
        </AvailabilityProvider>
      </div>
    </div>
  );
}
