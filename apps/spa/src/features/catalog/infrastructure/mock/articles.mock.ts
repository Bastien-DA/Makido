import type {
  Article,
  ArticleCategory,
  CustomizationGroup,
  CustomizationOption,
} from '../../domain/article';

function option(
  id: string,
  name: string,
  additionalPriceCents = 0,
): CustomizationOption {
  return { additionalPriceCents, id, incompatibleWith: [], name };
}

const burgerGroups: CustomizationGroup[] = [
  {
    id: 'sauces',
    includedSelections: 1,
    maxSelections: 1,
    minSelections: 0,
    name: 'Sauces',
    options: [
      option('teriyaki', 'Teriyaki'),
      option('spicy-mayo', 'Spicy Mayo'),
      option('wasabi', 'Wasabi'),
    ],
  },
  {
    id: 'supplements',
    includedSelections: 0,
    maxSelections: 3,
    minSelections: 0,
    name: 'Suppléments',
    options: [
      option('cheddar', 'Cheddar', 50),
      option('bacon', 'Bacon', 50),
      option('sans-oignons', 'Sans oignons'),
    ],
  },
];

const menuGroups: CustomizationGroup[] = [
  {
    id: 'accompagnement',
    includedSelections: 1,
    maxSelections: 1,
    minSelections: 1,
    name: 'Accompagnement',
    options: [
      option('frites', 'Frites Maison'),
      option('riz', 'Riz Japonais'),
      option('wakame', 'Salade Wakame'),
    ],
  },
  {
    id: 'boisson',
    includedSelections: 1,
    maxSelections: 1,
    minSelections: 1,
    name: 'Boisson',
    options: [
      option('the-vert', 'Thé Vert'),
      option('soda', 'Soda Japonais'),
      option('eau', 'Eau Plate'),
    ],
  },
];

const imageFolders: Record<ArticleCategory, string> = {
  BURGER: 'burgers',
  DESSERT: 'desserts',
  DRINK: 'drinks',
  MENU: 'menus',
  SAUCE: 'sauces',
  SIDE: 'sides',
};

/** The picture is public/images/<folder>/<id>.png, a placeholder until it exists */
function article(
  category: ArticleCategory,
  id: string,
  name: string,
  priceCents: number,
  details: Partial<Article> = {},
): Article {
  return {
    allergens: [],
    availableStock: 99,
    category,
    createdAt: '2026-01-01T10:00:00.000Z',
    customizations: [],
    description: '',
    id,
    imageUrl: `/images/${imageFolders[category]}/${id}.png`,
    name,
    priceCents,
    ...details,
  };
}

export const mockArticles: Article[] = [
  article('BURGER', 'sakura-burger', 'Sakura Burger', 1390, {
    // The newest burger is the one put forward on the home page
    createdAt: '2026-12-01T10:00:00.000Z',
    customizations: burgerGroups,
    description: 'Bœuf, cheddar, sauce teriyaki, oignons rouges',
  }),
  article('BURGER', 'tokyo-burger', 'Tokyo Burger', 1350, {
    customizations: burgerGroups,
    description: 'Poulet, sauce spicy, salade, tomates',
  }),
  article('BURGER', 'zen-burger', 'Zen Burger', 1290, {
    customizations: burgerGroups,
    description: 'Végétarien, galette de légumes, sauce miso',
  }),
  article('BURGER', 'umi-burger', 'Umi Burger', 1450, {
    customizations: burgerGroups,
    description: 'Bœuf, bacon, cheddar, sauce teriyaki',
  }),
  article('MENU', 'menu-sakura', 'Menu Sakura', 1790, {
    customizations: menuGroups,
    description: 'Sakura Burger, accompagnement et boisson au choix',
  }),
  article('MENU', 'menu-tokyo', 'Menu Tokyo', 1750, {
    customizations: menuGroups,
    description: 'Tokyo Burger, accompagnement et boisson au choix',
  }),
  article('SIDE', 'frites-maison', 'Frites Maison', 350),
  article('SIDE', 'riz-japonais', 'Riz Japonais', 350),
  article('SIDE', 'salade-wakame', 'Salade Wakame', 400),
  article('SIDE', 'gyozas', 'Gyozas (x5)', 550),
  article('DRINK', 'the-vert', 'Thé Vert', 250),
  article('DRINK', 'bubble-tea', 'Bubble Tea', 450),
  article('DRINK', 'soda-japonais', 'Soda Japonais', 300),
  article('DRINK', 'eau-plate', 'Eau Plate', 150),
  article('DESSERT', 'mochi-sakura', 'Mochi Sakura', 350),
  article('DESSERT', 'mochi-chocolat', 'Mochi Chocolat', 350),
  article('SAUCE', 'sauce-teriyaki', 'Sauce Teriyaki', 90),
  article('SAUCE', 'sauce-wasabi', 'Sauce Wasabi', 90),
];
