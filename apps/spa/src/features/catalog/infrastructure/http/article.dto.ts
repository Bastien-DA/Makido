import type { Article, ArticleCategory } from '../../domain/article';

/** JSON form of ArticleResponse in packages/contracts/proto/command.proto */
export interface ArticleDto {
  id: string;
  name: string;
  description?: null | string;
  category: ArticleCategory;
  /** In euros, unlike the order total which is in cents */
  price: number;
  imageUrl?: null | string;
  allergens?: null | string[];
  customizations?: CustomizationGroupDto[] | null;
  createdAt: string;
  stock?: number;
  /** Units held by unpaid commands */
  reserved?: number;
}

export interface ArticleListDto {
  articles: ArticleDto[];
}

interface CustomizationGroupDto {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  includedSelections: number;
  options: {
    id: string;
    name: string;
    additionalPrice: number;
    incompatibleWith?: null | { groupId: string; optionId: string }[];
  }[];
}

function toCents(euros: number): number {
  return Math.round(euros * 100);
}

export function toArticle(dto: ArticleDto): Article {
  return {
    allergens: dto.allergens ?? [],
    availableStock: Math.max((dto.stock ?? 0) - (dto.reserved ?? 0), 0),
    category: dto.category,
    createdAt: dto.createdAt,
    customizations: (dto.customizations ?? []).map((group) => ({
      ...group,
      options: group.options.map((option) => ({
        additionalPriceCents: toCents(option.additionalPrice),
        id: option.id,
        incompatibleWith: option.incompatibleWith ?? [],
        name: option.name,
      })),
    })),
    description: dto.description ?? '',
    id: dto.id,
    imageUrl: dto.imageUrl ?? null,
    name: dto.name,
    priceCents: toCents(dto.price),
  };
}
