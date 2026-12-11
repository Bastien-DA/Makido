import { delay } from '@/core/utils/delay';

import type { Article, ArticleCategory } from '../../domain/article';
import type { ArticleRepository } from '../../domain/article-repository';

import { mockArticles } from './articles.mock';

const LATENCY_MS = 250;

function stopListening(): void {
  // Nothing to stop: no stream is opened
}

export class MockArticleRepository implements ArticleRepository {
  async findByCategory(category: ArticleCategory): Promise<Article[]> {
    await delay(LATENCY_MS);

    return mockArticles.filter((article) => article.category === category);
  }

  async findById(id: string): Promise<Article> {
    await delay(LATENCY_MS);
    const article = mockArticles.find((item) => item.id === id);
    if (!article) {
      throw new Error(`Article introuvable : ${id}`);
    }

    return article;
  }

  /** The mock stock never changes */
  listenAvailability(): () => void {
    return stopListening;
  }
}
