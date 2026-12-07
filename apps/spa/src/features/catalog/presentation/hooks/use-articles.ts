import { useCallback } from 'react';

import { useDependencies } from '@/core/dependencies/DependenciesContext';
import { useAsync } from '@/shared/hooks/use-async';

import type { ArticleCategory } from '../../domain/article';

export function useArticlesByCategory(category: ArticleCategory) {
  const { articles } = useDependencies();

  return useAsync(
    useCallback(
      (signal: AbortSignal) => articles.findByCategory(category, signal),
      [articles, category],
    ),
  );
}

export function useArticle(id: string) {
  const { articles } = useDependencies();

  return useAsync(
    useCallback(
      (signal: AbortSignal) => articles.findById(id, signal),
      [articles, id],
    ),
  );
}
