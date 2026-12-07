import type { HttpClient } from '@/core/http/http-client';

import type { Article, ArticleCategory } from '../../domain/article';
import type { ArticleRepository } from '../../domain/article-repository';

import { type ArticleDto, type ArticleListDto, toArticle } from './article.dto';

export class HttpArticleRepository implements ArticleRepository {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async findByCategory(
    category: ArticleCategory,
    signal?: AbortSignal,
  ): Promise<Article[]> {
    const { articles } = await this.http.get<ArticleListDto>('/articles', {
      params: { category, onlyAvailable: 'true' },
      signal,
    });

    return articles.map((article) => toArticle(article));
  }

  async findById(id: string, signal?: AbortSignal): Promise<Article> {
    const article = await this.http.get<ArticleDto>(
      `/articles/${encodeURIComponent(id)}`,
      { signal },
    );

    return toArticle(article);
  }
}
