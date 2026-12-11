import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { useDependencies } from '@/core/dependencies/DependenciesContext';

import type { Article } from '../domain/article';

type AvailableStock = (article: Article) => number;

const AvailabilityContext = createContext<AvailableStock>(
  (article) => article.availableStock,
);

interface AvailabilityProviderProps {
  children: ReactNode;
}

/** Units left of every article: the live value once the gateway sent one */
export function AvailabilityProvider({
  children,
}: Readonly<AvailabilityProviderProps>) {
  const { articles } = useDependencies();
  const [live, setLive] = useState<ReadonlyMap<string, number>>(new Map());

  useEffect(
    () =>
      articles.listenAvailability(({ articleId, availableStock }) => {
        setLive((current) => new Map(current).set(articleId, availableStock));
      }),
    [articles],
  );

  const availableStock = useCallback(
    (article: Article) => live.get(article.id) ?? article.availableStock,
    [live],
  );

  return (
    <AvailabilityContext value={availableStock}>{children}</AvailabilityContext>
  );
}

export function useAvailableStock(): AvailableStock {
  return useContext(AvailabilityContext);
}
