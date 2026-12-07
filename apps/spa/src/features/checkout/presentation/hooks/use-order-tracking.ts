import { useEffect, useState } from 'react';

import { useDependencies } from '@/core/dependencies/DependenciesContext';

export type PaymentProgress = 'confirmed' | 'failed' | 'late' | 'waiting';

const LATE_AFTER_MS = 60_000;

/** Follows the payment and the ticket of an order, pushed by the gateway */
export function useOrderTracking(reference: string) {
  const { orders } = useDependencies();
  const [payment, setPayment] = useState<PaymentProgress>('waiting');
  const [isTicketReady, setIsTicketReady] = useState(false);

  useEffect(
    () =>
      orders.subscribe(reference, (event) => {
        switch (event) {
          case 'PAYMENT_FAILED': {
            setPayment('failed');
            break;
          }
          case 'PAYMENT_SUCCEEDED': {
            setPayment('confirmed');
            break;
          }
          case 'TICKET_READY': {
            setIsTicketReady(true);
            break;
          }
        }
      }),
    [orders, reference],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setPayment((current) => (current === 'waiting' ? 'late' : current));
    }, LATE_AFTER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  return { isTicketReady, payment };
}
