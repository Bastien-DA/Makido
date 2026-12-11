import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import type { PaymentMethod } from '../../domain/payment';

import { PaymentMethodIcon } from '../components/PaymentMethodIcon';
import { usePayment } from '../hooks/use-payment';

const methods: { label: string; value: PaymentMethod }[] = [
  { label: 'Carte bancaire', value: 'CARD' },
  { label: 'Apple Pay', value: 'APPLE_PAY' },
  { label: 'Google Pay', value: 'GOOGLE_PAY' },
  { label: 'Espèces', value: 'CASH' },
];

function getMessage(
  state: ReturnType<typeof usePayment>['state'],
  isCanceled: boolean,
): null | string {
  if (state === 'out-of-stock') {
    return "Un article de votre panier n'est plus disponible. Modifiez votre panier.";
  }
  if (state === 'error') {
    return "Le paiement n'a pas pu être lancé. Veuillez réessayer.";
  }

  return isCanceled ? 'Paiement annulé. Votre panier est conservé.' : null;
}

export function PaymentPage() {
  const { cart, totalCents } = useCart();
  const { pay, state } = usePayment();
  const location = useLocation();
  const [method, setMethod] = useState<PaymentMethod>('CARD');

  if (cart.lines.length === 0) {
    return <Navigate to={paths.cart} replace />;
  }
  if (cart.serviceMode === null) {
    return <Navigate to={paths.serviceMode} replace />;
  }

  const isPending = state === 'pending';
  const { canceled = false } = (location.state ?? {}) as { canceled?: boolean };
  const message = getMessage(state, canceled && !isPending);

  return (
    <Screen
      subtitle="Choisissez votre moyen de paiement"
      title="Paiement"
      footer={
        <>
          <BackLink to={paths.serviceMode} />
          <button
            className={buttonStyles.primary}
            disabled={isPending}
            type="button"
            onClick={() => {
              void pay(method);
            }}
          >
            {isPending ? 'Un instant…' : `Payer ${formatPrice(totalCents)}`}
            <Icon name="arrow-right" />
          </button>
        </>
      }
    >
      {message !== null && (
        <p
          className="mb-4 rounded-2xl border border-brand bg-[#2a1112] p-4 text-center text-lg"
          role="alert"
        >
          {message}
        </p>
      )}
      <fieldset className="flex flex-col gap-4" disabled={isPending}>
        <legend className="sr-only">Moyen de paiement</legend>
        {methods.map(({ label, value }) => (
          <label
            key={value}
            className="flex min-h-24 cursor-pointer items-center gap-6 rounded-2xl border-2 border-line/60 bg-panel px-6 text-xl has-checked:border-brand has-checked:bg-[#2a1112]"
          >
            <input
              checked={method === value}
              className="sr-only"
              name="payment-method"
              type="radio"
              value={value}
              onChange={() => {
                setMethod(value);
              }}
            />
            <PaymentMethodIcon method={value} />
            <span className="flex-1">{label}</span>
            {method === value && (
              <span className="grid size-9 place-items-center rounded-full bg-brand text-white">
                <Icon name="check" />
              </span>
            )}
          </label>
        ))}
      </fieldset>
    </Screen>
  );
}
