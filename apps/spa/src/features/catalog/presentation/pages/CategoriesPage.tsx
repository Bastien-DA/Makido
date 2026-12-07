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
      backTo={paths.home}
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
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-line/60 bg-panel"
              to={paths.category(category.slug)}
            >
              <Picture
                alt=""
                className="bg-linear-to-br from-[#33211d] to-[#171110] min-h-0 flex-1"
                icon={category.icon}
                src={category.imageUrl}
              />
              <span className="py-3 text-center text-lg font-medium @xl:text-xl">
                {category.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
