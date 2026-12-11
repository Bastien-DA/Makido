import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';

import { useDependencies } from '@/core/dependencies/DependenciesContext';
import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { SakuraBranch, Sunrise, WaveCounter } from '@/shared/ui/Decor';
import { Icon } from '@/shared/ui/Icon';

import { type Command, formatCommandNumber } from '../../domain/command';
import { useCommandTracking } from '../hooks/use-command-tracking';

export function CommandPage() {
  const { session } = useDependencies();
  // Read once: the session is cleared as soon as the payment is confirmed
  const [command] = useState(() => session.load()?.command ?? null);

  return command ? (
    <CommandProgress command={command} />
  ) : (
    <Navigate to={paths.home} replace />
  );
}

interface CommandProgressProps {
  command: Command;
}

function CommandProgress({ command }: Readonly<CommandProgressProps>) {
  const { session } = useDependencies();
  const { clear } = useCart();
  const navigate = useNavigate();
  const { payment, receiptUrl, ticketUrl } = useCommandTracking(
    command.reference,
  );

  // The next customer starts from scratch, even with the very same cart
  const endSession = useCallback(() => {
    clear();
    session.clear();
  }, [session, clear]);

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
          <CommandNumber reference={command.shortReference} />
          <p className="text-lg text-muted" role="status">
            {ticketUrl === null
              ? 'Votre ticket est en préparation…'
              : 'Votre ticket est prêt'}
          </p>
          <div className="flex w-full max-w-md flex-col gap-3">
            {ticketUrl ? (
              <DownloadLink href={ticketUrl} label="Ticket de commande" />
            ) : null}
            {receiptUrl ? (
              <DownloadLink href={receiptUrl} label="Ticket de caisse" />
            ) : null}
          </div>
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
          <CommandNumber reference={command.shortReference} />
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

interface DownloadLinkProps {
  href: string;
  label: string;
}

/** The document server answers with an attachment: the browser saves the PDF */
function DownloadLink({ href, label }: Readonly<DownloadLinkProps>) {
  return (
    <a className={buttonStyles.outline} href={href}>
      <Icon name="download" />
      {label}
    </a>
  );
}

interface CommandNumberProps {
  reference: string;
}

function CommandNumber({ reference }: Readonly<CommandNumberProps>) {
  return (
    <p className="w-full max-w-md rounded-2xl bg-cream px-8 py-6 text-xl text-onyx">
      Votre numéro de commande
      <strong className="mt-1 block text-6xl font-medium tabular-nums">
        {formatCommandNumber(reference)}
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
