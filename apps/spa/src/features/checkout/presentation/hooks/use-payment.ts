import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useDependencies } from '@/core/dependencies/DependenciesContext';
import { HttpError } from '@/core/http/http-client';
import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';

import type { PaymentMethod } from '../../domain/payment';

type PaymentState = 'error' | 'idle' | 'out-of-stock' | 'pending';

export function usePayment() {
  const { checkout } = useDependencies();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [state, setState] = useState<PaymentState>('idle');

  const pay = async (method: PaymentMethod) => {
    setState('pending');
    try {
      const { redirectUrl } = await checkout(cart, method);
      if (redirectUrl === null) {
        await navigate(paths.command);
      } else {
        // Page of the provider, which sends the customer back to /payment/*
        globalThis.location.assign(redirectUrl);
      }
    } catch (error) {
      console.error(error);
      setState(
        error instanceof HttpError && error.code === 'OUT_OF_STOCK'
          ? 'out-of-stock'
          : 'error',
      );
    }
  };

  return { pay, state };
}
