import type { Article, ArticleAvailability, ArticleCategory } from './article';

export interface ArticleRepository {
  findByCategory(
    category: ArticleCategory,
    signal?: AbortSignal,
  ): Promise<Article[]>;
  findById(id: string, signal?: AbortSignal): Promise<Article>;
  /** Returns the function that stops listening */
  listenAvailability(
    onChange: (availability: ArticleAvailability) => void,
  ): () => void;
}
