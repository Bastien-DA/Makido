import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

import { RequestLoggerMiddleware } from './core/middleware/request-logger.middleware.js';
import { ArticlesModule } from './features/articles/articles.module.js';
import { OrdersModule } from './features/orders/orders.module.js';

@Module({
  imports: [ArticlesModule, OrdersModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
