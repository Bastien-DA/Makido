import { Link } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { paths } from '@/shared/paths';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

import { type Article, isCustomizable } from '../../domain/article';
import { categoryOf } from '../categories';

interface ArticleCardProps {
  article: Article;
  /** Units left: greyed out at 0, no more than this in the cart */
  availableStock: number;
  onAdd: () => void;
  quantityInCart: number;
}

const addButton =
  'relative grid size-16 shrink-0 place-items-center rounded-xl border border-line bg-raised text-cream before:absolute before:-inset-3 disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40';

/** Tapping + opens the options when there are some, otherwise adds the article */
export function ArticleCard({
  article,
  availableStock,
  onAdd,
  quantityInCart,
}: Readonly<ArticleCardProps>) {
  const isUnavailable = availableStock <= 0;
  const canAdd = quantityInCart < availableStock;
  const content = (
    <>
      <Icon name="plus" />
      {quantityInCart > 0 && (
        <span className="absolute -top-2 -right-2 grid h-7 min-w-7 place-items-center rounded-full bg-cream px-1 text-sm font-semibold text-onyx">
          {quantityInCart}
          <span className="sr-only"> dans le panier</span>
        </span>
      )}
    </>
  );

  return (
    <li
      className={`flex items-center gap-5 rounded-2xl border border-line/60 bg-panel p-4 pr-6 ${isUnavailable ? 'opacity-50 grayscale' : ''}`}
    >
      <Picture
        alt=""
        className="h-28 w-28 shrink-0 rounded-xl @xl:h-36 @xl:w-40"
        icon={categoryOf(article.category).icon}
        src={article.imageUrl}
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-medium">{article.name}</h2>
        {article.description !== '' && (
          <p className="mt-1 text-base leading-snug text-muted">
            {article.description}
          </p>
        )}
        <p className="mt-2 text-2xl font-medium tabular-nums">
          {formatPrice(article.priceCents)}
        </p>
        {isUnavailable && (
          <p className="mt-1 text-base font-medium text-muted">Indisponible</p>
        )}
      </div>
      {isCustomizable(article) ? (
        <Link
          aria-disabled={!canAdd}
          aria-label={`Personnaliser : ${article.name}`}
          className={addButton}
          tabIndex={canAdd ? undefined : -1}
          to={paths.article(article.id)}
        >
          {content}
        </Link>
      ) : (
        <button
          aria-label={`Ajouter : ${article.name}`}
          className={addButton}
          disabled={!canAdd}
          type="button"
          onClick={onAdd}
        >
          {content}
        </button>
      )}
    </li>
  );
}
