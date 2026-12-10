import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';

import { useDependencies } from '@/core/dependencies/DependenciesContext';
import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { SakuraBranch, Sunrise, WaveCounter } from '@/shared/ui/Decor';
import { Icon } from '@/shared/ui/Icon';

import { formatOrderNumber, type Order } from '../../domain/order';
import { useOrderTracking } from '../hooks/use-order-tracking';

export function OrderPage() {
  const { command } = useDependencies();
  // Read once: the command is cleared as soon as the payment is confirmed
  const [order] = useState(() => command.load()?.order ?? null);

  return order ? (
    <OrderStatus order={order} />
  ) : (
    <Navigate to={paths.home} replace />
  );
}

interface OrderStatusProps {
  order: Order;
}

function OrderStatus({ order }: Readonly<OrderStatusProps>) {
  const { command } = useDependencies();
  const { clear } = useCart();
  const navigate = useNavigate();
  const { isTicketReady, payment } = useOrderTracking(order.reference);

  // The next customer starts from scratch, even with the very same cart
  const endSession = useCallback(() => {
    clear();
    command.clear();
  }, [command, clear]);

  useEffect(() => {
    if (payment === 'confirmed') {
      endSession();
    }
  }, [endSession, payment]);

  const homeButton = (
    <button
      className={`${buttonStyles.primary} w-full max-w-md`}
      type="button"
      onClick={() => {
        endSession();
        void navigate(paths.home);
      }}
    >
      <Icon name="home" />
      Retour à l’accueil
    </button>
  );

  switch (payment) {
    case 'confirmed': {
      return (
        <StatusScreen
          emblem={<Icon name="check" className="size-28" />}
          text="Merci pour votre confiance"
          title="Commande confirmée"
        >
          <OrderNumber reference={order.reference} />
          <p className="text-lg text-muted" role="status">
            {isTicketReady
              ? 'Votre ticket est prêt'
              : 'Votre ticket est en préparation…'}
          </p>
          {homeButton}
        </StatusScreen>
      );
    }
    case 'failed': {
      return (
        <StatusScreen
          emblem={<Icon name="card" className="size-24" />}
          text="Votre panier est conservé, vous pouvez réessayer."
          title="Paiement refusé"
        >
          <Link
            className={`${buttonStyles.primary} w-full max-w-md`}
            to={paths.payment}
            replace
          >
            Réessayer le paiement
            <Icon name="arrow-right" />
          </Link>
        </StatusScreen>
      );
    }
    case 'late': {
      return (
        <StatusScreen
          emblem={<Icon name="card" className="size-24" />}
          text="Présentez ce numéro au comptoir, notre équipe va vérifier votre paiement."
          title="Confirmation en attente"
        >
          <OrderNumber reference={order.reference} />
          {homeButton}
        </StatusScreen>
      );
    }
    case 'waiting': {
      return (
        <StatusScreen
          emblem={<Icon name="card" className="size-24" />}
          text="Nous attendons la confirmation de votre paiement"
          title="Paiement en cours…"
        />
      );
    }
  }
}

interface OrderNumberProps {
  reference: string;
}

function OrderNumber({ reference }: Readonly<OrderNumberProps>) {
  return (
    <p className="w-full max-w-md rounded-2xl bg-cream px-8 py-6 text-xl text-onyx">
      Votre numéro de commande
      <strong className="mt-1 block text-6xl font-medium tabular-nums">
        {formatOrderNumber(reference)}
      </strong>
    </p>
  );
}

interface StatusScreenProps {
  children?: ReactNode;
  emblem: ReactNode;
  text: string;
  title: string;
}

function StatusScreen({
  children,
  emblem,
  text,
  title,
}: Readonly<StatusScreenProps>) {
  return (
    <main className="relative isolate flex h-full flex-col items-center justify-center-safe gap-8 overflow-x-hidden overflow-y-auto px-6 py-10 text-center">
      <WaveCounter />
      <div className="relative isolate grid size-104 max-w-full shrink-0 place-items-center">
        <Sunrise className="inset-0 -z-10 size-full" />
        <SakuraBranch className="top-20 -left-28 -z-10 w-48 @xl:w-56" />
        <div className="grid size-48 place-items-center rounded-full border-4 border-cream bg-onyx">
          {emblem}
        </div>
      </div>
      <div role="status">
        <h1 className="text-4xl font-medium text-balance">{title}</h1>
        <p className="mt-2 text-xl text-balance text-muted">{text}</p>
      </div>
      {children}
    </main>
  );
}
