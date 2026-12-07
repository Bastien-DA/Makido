import { Module } from '@nestjs/common';

import { CommandClientModule } from '../../core/command-client.module.js';
import { articlesProviders } from './di/articles.provider.js';
import { ArticlesController } from './presentation/articles.controller.js';

@Module({
  imports: [CommandClientModule],
  controllers: [ArticlesController],
  providers: articlesProviders,
})
export class ArticlesModule {}
