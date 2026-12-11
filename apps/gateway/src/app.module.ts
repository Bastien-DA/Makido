import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

import { ArticleClientModule } from './core/article-client.module.js';
import { CommandClientModule } from './core/command-client.module.js';
import { PaymentClientModule } from './core/payment-client.module.js';
import { RequestLoggerMiddleware } from './core/middleware/request-logger.middleware.js';
import { ArticlesModule } from './features/articles/articles.module.js';
import { CommandModule } from './features/command/command.module.js';
import { PaymentsService } from './features/payment/domain/services/payments.service.js';
import { PaymentReceiptController } from './features/payment/presentation/payment-receipt.controller.js';
import { PaymentsController } from './features/payment/presentation/payments.controller.js';

@Module({
  controllers: [PaymentReceiptController, PaymentsController],
  imports: [
    ArticleClientModule,
    CommandClientModule,
    PaymentClientModule,
    ArticlesModule,
    CommandModule,
  ],
  providers: [PaymentsService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
