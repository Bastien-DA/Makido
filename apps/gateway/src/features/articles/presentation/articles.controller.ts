import {
  ArticleCategoryEnum,
  type ArticleCategory,
  type GetArticlesResponse,
} from '@makido/contracts';
import {
  Controller,
  DefaultValuePipe,
  Get,
  ParseBoolPipe,
  ParseEnumPipe,
  Query,
} from '@nestjs/common';

import { ArticlesService } from '../domain/services/articles.service.js';

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  getArticles(
    @Query('onlyAvailable', new DefaultValuePipe(true), ParseBoolPipe)
    onlyAvailable = true,
    @Query(
      'category',
      new ParseEnumPipe(ArticleCategoryEnum, { optional: true }),
    )
    category?: ArticleCategory,
  ): Promise<GetArticlesResponse> {
    return this.articlesService.getArticles({
      onlyAvailable,
      category,
    });
  }
}
