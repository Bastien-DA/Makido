import {
  Article,
  type ArticleCategory,
  ArticleCategoryEnum,
  type GetArticlesResponse,
} from '@makido/contracts';
import {
  Controller,
  Get,
  type MessageEvent,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Query,
  Sse,
} from '@nestjs/common';
import { interval, map, merge, Observable } from 'rxjs';

import { ArticlesService } from '../domain/services/articles.service.js';

const SSE_KEEP_ALIVE_MS = 25_000;

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  getArticles(
    @Query(
      'category',
      new ParseEnumPipe(ArticleCategoryEnum, { optional: true }),
    )
    category?: ArticleCategory,
  ): Promise<GetArticlesResponse> {
    // The kiosk greys out the articles out of stock: it needs them too
    return this.articlesService.getArticles({ category, onlyAvailable: false });
  }

  /** Units left of an article, sent to the kiosks when they change */
  @Sse('events')
  availabilityEvents(): Observable<MessageEvent> {
    const availability = this.articlesService
      .getAvailability()
      .pipe(map((data): MessageEvent => ({ type: 'availability', data })));
    const keepAlive = interval(SSE_KEEP_ALIVE_MS).pipe(
      map((): MessageEvent => ({ comment: 'keep-alive' })),
    );

    return merge(availability, keepAlive);
  }

  @Get(':id')
  getArticleById(
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<Article> {
    return this.articlesService.getArticleById(id);
  }
}
