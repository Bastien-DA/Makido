import type { Article, ArticleCategory } from './article';

export interface ArticleRepository {
  findByCategory(
    category: ArticleCategory,
    signal?: AbortSignal,
  ): Promise<Article[]>;
  findById(id: string, signal?: AbortSignal): Promise<Article>;
}
