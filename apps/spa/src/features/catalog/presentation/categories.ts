import type { IconName } from '@/shared/ui/Icon';

import { paths } from '@/shared/paths';

import type { ArticleCategory } from '../domain/article';

export interface CategoryView {
  category: ArticleCategory;
  icon: IconName;
  imageUrl: string;
  label: string;
  /** Next step suggested once the customer is done with the category */
  nextPath: null | string;
  slug: string;
  subtitle: string;
  title: string;
}

/** How each category of the catalog is presented, in display order */
export const categories: CategoryView[] = [
  {
    category: 'BURGER',
    icon: 'burger',
    imageUrl: '/images/categories/burgers.png',
    label: 'Burgers',
    nextPath: null,
    slug: 'burgers',
    subtitle: 'Un goût unique, inspiré du Japon',
    title: 'Nos Burgers',
  },
  {
    category: 'SIDE',
    icon: 'side',
    imageUrl: '/images/categories/accompagnements.png',
    label: 'Accompagnements',
    nextPath: paths.category('boissons'),
    slug: 'accompagnements',
    subtitle: 'À partager… ou pas !',
    title: 'Accompagnements',
  },
  {
    category: 'DRINK',
    icon: 'drink',
    imageUrl: '/images/categories/boissons.png',
    label: 'Boissons',
    nextPath: paths.cart,
    slug: 'boissons',
    subtitle: 'Rafraîchissez votre expérience',
    title: 'Boissons',
  },
  {
    category: 'DESSERT',
    icon: 'dessert',
    imageUrl: '/images/categories/desserts.png',
    label: 'Desserts',
    nextPath: null,
    slug: 'desserts',
    subtitle: 'Une touche de douceur',
    title: 'Desserts',
  },
  {
    category: 'MENU',
    icon: 'menu',
    imageUrl: '/images/categories/menus.png',
    label: 'Menus',
    nextPath: null,
    slug: 'menus',
    subtitle: 'Un burger, un accompagnement, une boisson',
    title: 'Nos Menus',
  },
  {
    category: 'SAUCE',
    icon: 'sauce',
    imageUrl: '/images/categories/sauces.png',
    label: 'Sauces',
    nextPath: null,
    slug: 'sauces',
    subtitle: 'Pour relever le tout',
    title: 'Sauces',
  },
];

export function categoryOf(category: ArticleCategory): CategoryView {
  return categories.find((item) => item.category === category) ?? categories[0];
}
