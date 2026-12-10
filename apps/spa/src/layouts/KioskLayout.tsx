import { Outlet } from 'react-router';

import { CartProvider } from '@/features/cart/presentation/CartContext';

export function KioskLayout() {
  return (
    <div className="makido kiosk bg-onyx font-sans text-cream">
      <div className="@container relative mx-auto h-dvh w-full max-w-3xl">
        <CartProvider>
          <Outlet />
        </CartProvider>
      </div>
    </div>
  );
}
