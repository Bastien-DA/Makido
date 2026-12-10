import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { config } from './config.js';
import { ArticleService } from './domain/article.service.js';
import { ArticleRepository } from './domain/ports/article.repository.js';
import { ArticleEntity } from './infrastructure/database/postgres/article.entity.js';
import { InitialArticles1765000000000 } from './infrastructure/database/postgres/migrations/1765000000000-initial-articles.js';
import { StockReservations1765100000000 } from './infrastructure/database/postgres/migrations/1765100000000-stock-reservations.js';
import { PostgresArticleRepository } from './infrastructure/database/postgres/postgres-article.repository.js';
import { StockReservationEntity } from './infrastructure/database/postgres/stock-reservation.entity.js';
import { ArticleController } from './presentation/grpc/article.controller.js';
import { ReservationExpiryJob } from './presentation/schedule/reservation-expiry.job.js';

// The only place that picks the implementations: to change database, change
// its line here. The domain only knows the ports
@Module({
  controllers: [ArticleController],
  imports: [
    TypeOrmModule.forRoot({
      entities: [ArticleEntity, StockReservationEntity],
      // Run at startup: the schema is always the one of the code
      migrations: [
        InitialArticles1765000000000,
        StockReservations1765100000000,
      ],
      migrationsRun: true,
      synchronize: false,
      type: 'postgres',
      url: config.databaseUrl,
    }),
    TypeOrmModule.forFeature([ArticleEntity]),
  ],
  providers: [
    ArticleService,
    ReservationExpiryJob,
    { provide: ArticleRepository, useClass: PostgresArticleRepository },
  ],
})
export class AppModule {}
