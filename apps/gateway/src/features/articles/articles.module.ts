import { Module } from '@nestjs/common';

import { articlesProviders } from './di/articles.provider.js';
import { ArticlesController } from './presentation/articles.controller.js';

@Module({
  controllers: [ArticlesController],
  providers: articlesProviders,
})
export class ArticlesModule {}
