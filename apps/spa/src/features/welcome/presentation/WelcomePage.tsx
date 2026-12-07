import { Link } from 'react-router';

import { categories } from '@/features/catalog/presentation/categories';
import { paths } from '@/shared/paths';
import { WaveCounter } from '@/shared/ui/Decor';
import { Picture } from '@/shared/ui/Picture';

import { CartBar } from './components/CartBar';
import { Hero } from './components/Hero';
import { NewArticleBanner } from './components/NewArticleBanner';

const HIGHLIGHTED_CATEGORIES = categories.slice(0, 4);

export function WelcomePage() {
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      <WaveCounter />
      <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-5 pt-6 pb-4 @xl:px-8">
        <Hero />

        <h2 className="mt-8 mb-4 text-2xl font-medium">Nos catégories</h2>
        <ul className="grid grid-cols-2 gap-4 @xl:grid-cols-4 @xl:gap-3">
          {HIGHLIGHTED_CATEGORIES.map((category) => (
            <li key={category.slug}>
              <Link
                className="flex flex-col items-center gap-3 rounded-2xl border border-line/60 bg-panel px-1 py-4 font-medium active:bg-raised @xl:text-sm"
                to={paths.category(category.slug)}
              >
                <Picture
                  alt=""
                  className="size-28"
                  icon={category.icon}
                  src={category.imageUrl}
                />
                {category.label}
              </Link>
            </li>
          ))}
        </ul>

        <NewArticleBanner />
      </main>
      <CartBar />
    </div>
  );
}
