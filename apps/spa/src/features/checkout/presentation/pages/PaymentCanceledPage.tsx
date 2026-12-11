import { useEffect } from 'react';
import { Navigate } from 'react-router';

import { useDependencies } from '@/core/dependencies/DependenciesContext';
import { paths } from '@/shared/paths';

/** Return URL of the provider when the customer leaves without paying */
export function PaymentCanceledPage() {
  const { payments, session } = useDependencies();

  useEffect(() => {
    const command = session.load()?.command;
    if (!command) return;
    // The page can no longer be paid and the stock goes back to the shelf
    payments.cancel(command).catch((error: unknown) => {
      console.error(error);
    });
  }, [payments, session]);

  return <Navigate to={paths.payment} state={{ canceled: true }} replace />;
}
