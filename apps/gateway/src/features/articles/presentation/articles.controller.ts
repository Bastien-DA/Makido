import type { ArticleCategory, GetArticlesResponse } from '@makido/contracts';
import { BadRequestException, Controller, Get, Query } from '@nestjs/common';

import { ArticlesService } from '../domain/services/articles.service.js';

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  getArticles(
    @Query('onlyAvailable') onlyAvailable?: string,
    @Query('category') category?: ArticleCategory,
  ): Promise<GetArticlesResponse> {
    if (onlyAvailable !== undefined && !['true', 'false'].includes(onlyAvailable)) {
      throw new BadRequestException('onlyAvailable doit être true ou false.');
    }
    if (
      category !== undefined &&
      !['BURGER', 'MENU', 'SIDE', 'DRINK', 'DESSERT', 'SAUCE'].includes(category)
    ) {
      throw new BadRequestException('Catégorie d’article invalide.');
    }

    return this.articlesService.getArticles({
      onlyAvailable: onlyAvailable === undefined ? true : onlyAvailable === 'true',
      category,
    });
  }
}
