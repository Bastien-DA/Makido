import { Link } from 'react-router';

import { findNewest } from '@/features/catalog/domain/article';
import { useArticlesByCategory } from '@/features/catalog/presentation/hooks/use-articles';
import { paths } from '@/shared/paths';
import { Waves } from '@/shared/ui/Decor';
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
      className="relative isolate mt-4 grid min-h-48 grid-cols-[1.3fr_1fr] items-stretch overflow-hidden rounded-3xl border border-line bg-linear-to-r from-[#1d1110] via-[#471a1e] to-[#5d2024]"
      to={paths.article(article.id)}
    >
      <Waves side="left" className="bottom-0 -z-10 h-28 w-56" />
      <span className="flex flex-col items-start justify-center gap-1.5 py-3 pl-6">
        <span className="-rotate-6 rounded-full bg-brand px-5 py-1 font-brush text-xl">
          Nouveau !
        </span>
        <span className="-rotate-3 font-brush text-[clamp(1.8rem,5.6cqw,2.7rem)] leading-tight">
          {article.name}
        </span>
        <span className="text-base text-muted">
          Un goût unique, inspiré du Japon
        </span>
        <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-cream px-5 py-2 font-medium text-onyx">
          Découvrir
          <Icon name="arrow-right" className="size-5" />
        </span>
      </span>
      <Picture
        alt=""
        className="m-4 rounded-2xl"
        icon="burger"
        src={article.imageUrl}
      />
    </Link>
  );
}
