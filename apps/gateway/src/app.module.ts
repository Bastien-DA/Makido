import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

import { ArticleClientModule } from './core/article-client.module.js';
import { CommandClientModule } from './core/command-client.module.js';
import { RequestLoggerMiddleware } from './core/middleware/request-logger.middleware.js';
import { ArticlesModule } from './features/articles/articles.module.js';
import { CommandModule } from './features/command/command.module.js';
import { PaymentReceiptController } from './features/payment/presentation/payment-receipt.controller.js';

@Module({
  controllers: [PaymentReceiptController],
  imports: [
    ArticleClientModule,
    CommandClientModule,
    ArticlesModule,
    CommandModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
