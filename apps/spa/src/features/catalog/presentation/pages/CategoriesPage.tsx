import { Link } from 'react-router';

import { CartLink } from '@/features/cart/presentation/components/CartLink';
import { paths } from '@/shared/paths';
import { BackLink } from '@/shared/ui/BackLink';
import { Picture } from '@/shared/ui/Picture';
import { Screen } from '@/shared/ui/Screen';

import { categories } from '../categories';

export function CategoriesPage() {
  return (
    <Screen
      subtitle="Choisissez une catégorie"
      title="Nos catégories"
      footer={
        <>
          <BackLink to={paths.home} />
          <CartLink />
        </>
      }
    >
      <ul className="grid h-full min-h-[36rem] grid-cols-2 grid-rows-3 gap-4">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link
              className="flex h-full flex-col gap-4 rounded-2xl border border-line/60 bg-panel p-4 active:bg-raised"
              to={paths.category(category.slug)}
            >
              <Picture
                alt=""
                className="min-h-0 flex-1"
                icon={category.icon}
                src={category.imageUrl}
              />
              <span className="text-center text-xl font-medium">
                {category.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
