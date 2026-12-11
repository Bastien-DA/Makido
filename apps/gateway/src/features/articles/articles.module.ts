import { Module } from '@nestjs/common';

import { articlesProviders } from './di/articles.provider.js';
import { ArticleEventsController } from './presentation/article-events.controller.js';
import { ArticlesController } from './presentation/articles.controller.js';

@Module({
  controllers: [ArticlesController, ArticleEventsController],
  providers: articlesProviders,
})
export class ArticlesModule {}
