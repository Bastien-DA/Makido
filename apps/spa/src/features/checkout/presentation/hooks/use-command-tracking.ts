import { useEffect, useState } from 'react';

import { useDependencies } from '@/core/dependencies/DependenciesContext';

export type PaymentProgress = 'confirmed' | 'failed' | 'late' | 'waiting';

const LATE_AFTER_MS = 60_000;

/** Follows the payment, the ticket and the receipt of a command, pushed by the gateway */
export function useCommandTracking(reference: string) {
  const { commands } = useDependencies();
  const [payment, setPayment] = useState<PaymentProgress>('waiting');
  const [ticketUrl, setTicketUrl] = useState<null | string>(null);
  const [receiptUrl, setReceiptUrl] = useState<null | string>(null);

  useEffect(
    () =>
      commands.subscribe(reference, (event) => {
        switch (event.type) {
          case 'PAYMENT_CONFIRMED': {
            setPayment('confirmed');
            break;
          }
          case 'PAYMENT_PENDING': {
            // ! Update to open page of stripe
            break;
          }
          case 'RECEIPT_READY': {
            setReceiptUrl(event.url);
            break;
          }
          case 'TICKET_READY': {
            setTicketUrl(event.url);
            break;
          }
        }
      }),
    [commands, reference],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setPayment((current) => (current === 'waiting' ? 'late' : current));
    }, LATE_AFTER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  return { payment, receiptUrl, ticketUrl };
}
