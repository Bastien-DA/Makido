import { Link } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { findNewest } from '@/features/catalog/domain/article';
import { useArticlesByCategory } from '@/features/catalog/presentation/hooks/use-articles';
import { paths } from '@/shared/paths';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

/** Puts the latest burger forward. Optional: hidden while the catalog is missing */
export function NewArticleBanner() {
  const { state } = useArticlesByCategory('BURGER');
  const article = state.status === 'success' ? findNewest(state.data) : null;
  if (!article) {
    return null;
  }

  return (
    <Link
      className="mt-4 grid max-h-72 min-h-48 flex-1 grid-cols-[1.4fr_1fr] gap-4 rounded-2xl border border-line/60 bg-panel p-6 active:bg-raised"
      to={paths.article(article.id)}
    >
      <span className="flex flex-col items-start justify-center">
        <span className="text-muted">Nouveau</span>
        <span className="mt-1 text-3xl font-medium">{article.name}</span>
        {article.description !== '' && (
          <span className="mt-2 text-muted">{article.description}</span>
        )}
        <span className="mt-4 flex items-center gap-3 text-2xl font-medium tabular-nums">
          {formatPrice(article.priceCents)}
          <Icon name="arrow-right" />
        </span>
      </span>
      <Picture alt="" icon="burger" src={article.imageUrl} />
    </Link>
  );
}
