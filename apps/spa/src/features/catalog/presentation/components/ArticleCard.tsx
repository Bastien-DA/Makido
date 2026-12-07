import { Link } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { paths } from '@/shared/paths';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

import { type Article, isCustomizable } from '../../domain/article';
import { categoryOf } from '../categories';

interface ArticleCardProps {
  article: Article;
  onAdd: () => void;
  quantityInCart: number;
}

const addButton =
  'relative grid size-14 shrink-0 place-items-center rounded-full bg-brand text-white before:absolute before:-inset-3';

/** Tapping + opens the options when there are some, otherwise adds the article */
export function ArticleCard({
  article,
  onAdd,
  quantityInCart,
}: Readonly<ArticleCardProps>) {
  const content = (
    <>
      <Icon name="plus" className="size-7" />
      {quantityInCart > 0 && (
        <span className="absolute -top-2 -right-2 grid h-7 min-w-7 place-items-center rounded-full bg-cream px-1 text-sm font-semibold text-onyx">
          {quantityInCart}
          <span className="sr-only"> dans le panier</span>
        </span>
      )}
    </>
  );

  return (
    <li className="flex items-center gap-5 rounded-2xl border border-line/60 bg-panel/90 p-3 pr-5">
      <Picture
        alt=""
        className="bg-linear-to-br from-[#33211d] to-[#171110] h-28 w-28 shrink-0 rounded-xl @xl:h-36 @xl:w-40"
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
        <p className="mt-1 text-2xl font-medium">
          {formatPrice(article.priceCents)}
        </p>
      </div>
      {isCustomizable(article) ? (
        <Link
          aria-label={`Personnaliser : ${article.name}`}
          className={addButton}
          to={paths.article(article.id)}
        >
          {content}
        </Link>
      ) : (
        <button
          aria-label={`Ajouter : ${article.name}`}
          className={addButton}
          type="button"
          onClick={onAdd}
        >
          {content}
        </button>
      )}
    </li>
  );
}
