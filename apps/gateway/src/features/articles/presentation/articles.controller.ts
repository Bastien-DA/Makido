import {
  type ArticleCategory,
  ArticleCategoryEnum,
  type GetArticlesResponse,
} from '@makido/contracts';
import {
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';

import { ArticlesService } from '../domain/services/articles.service.js';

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
    return this.articlesService.getArticles({
      category,
    });
  }

  @Get(':id')
  getArticleById(
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<GetArticlesResponse> {
    return this.articlesService.getArticleById(id);
  }
}
