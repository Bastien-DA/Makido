import { Link } from 'react-router';

import { categories } from '@/features/catalog/presentation/categories';
import { paths } from '@/shared/paths';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

import { CartBar } from './components/CartBar';
import { Hero } from './components/Hero';
import { NewArticleBanner } from './components/NewArticleBanner';

const HIGHLIGHTED_CATEGORIES = categories.slice(0, 4);

export function WelcomePage() {
  return (
    <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-4">
        <Hero />

        <div className="px-5 @xl:px-7">
          <h2 className="my-4 flex items-center gap-6 text-2xl font-medium before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            Nos catégories
          </h2>
          <ul className="grid grid-cols-2 gap-4 @xl:grid-cols-4">
            {HIGHLIGHTED_CATEGORIES.map((category) => (
              <li key={category.slug}>
                <Link
                  className="block overflow-hidden rounded-2xl border border-line/70 bg-panel"
                  to={paths.category(category.slug)}
                >
                  <Picture
                    alt=""
                    className="bg-linear-to-br from-[#33211d] to-[#171110] h-28"
                    icon={category.icon}
                    src={category.imageUrl}
                  />
                  <span className="flex min-h-14 items-center justify-between gap-1 px-2.5 text-[0.8125rem] tracking-tight font-medium">
                    {category.label}
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#5a4038]">
                      <Icon name="arrow-right" className="size-4" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <NewArticleBanner />
        </div>
      </main>
      <CartBar />
    </div>
  );
}
