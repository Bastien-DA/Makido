import { Module } from '@nestjs/common';

import { CommandClientModule } from '../../core/command-client.module.js';
import { ArticlesController } from './presentation/articles.controller.js';
import { ArticlesService } from './domain/services/articles.service.js';

@Module({
  imports: [CommandClientModule],
  controllers: [ArticlesController],
  providers: [ArticlesService],
})
export class ArticlesModule {}
