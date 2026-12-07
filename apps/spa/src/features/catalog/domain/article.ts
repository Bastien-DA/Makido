export type ArticleCategory =
  'BURGER' | 'DESSERT' | 'DRINK' | 'MENU' | 'SAUCE' | 'SIDE';

export interface OptionReference {
  groupId: string;
  optionId: string;
}

export interface CustomizationOption {
  id: string;
  name: string;
  additionalPriceCents: number;
  incompatibleWith: OptionReference[];
}

export interface CustomizationGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  /** Selections already covered by the price of the article */
  includedSelections: number;
  options: CustomizationOption[];
}

export interface Article {
  id: string;
  name: string;
  description: string;
  category: ArticleCategory;
  priceCents: number;
  imageUrl: null | string;
  allergens: string[];
  customizations: CustomizationGroup[];
  createdAt: string;
}

export function isCustomizable(article: Article): boolean {
  return article.customizations.length > 0;
}

export function findNewest(articles: Article[]): Article | null {
  return (
    articles
      .toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .at(0) ?? null
  );
}
