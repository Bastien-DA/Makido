import type { ReactNode } from 'react';

import type { AsyncState } from '../hooks/use-async';

import { buttonStyles } from './button-styles';

interface AsyncViewProps<T> {
  children: (data: T) => ReactNode;
  onRetry: () => void;
  state: AsyncState<T>;
}

export function AsyncView<T>({
  children,
  onRetry,
  state,
}: Readonly<AsyncViewProps<T>>) {
  if (state.status === 'loading') {
    return (
      <p className="py-20 text-center text-lg text-muted" role="status">
        Chargement…
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-center gap-6 py-20" role="alert">
        <p className="text-center text-lg">
          Impossible de charger la carte pour le moment.
        </p>
        <button
          className={buttonStyles.primary}
          type="button"
          onClick={onRetry}
        >
          Réessayer
        </button>
      </div>
    );
  }

  return <>{children(state.data)}</>;
}
