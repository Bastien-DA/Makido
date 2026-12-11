import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';

import { config } from './config.js';
import { CommandService } from './domain/command.service.js';
import { ArticleCatalog } from './domain/ports/article-catalog.js';
import { CommandNotifier } from './domain/ports/command-notifier.js';
import { CommandRepository } from './domain/ports/command.repository.js';
import { TicketSender } from './domain/ports/ticket-sender.js';
import { GrpcArticleCatalog } from './infrastructure/catalog/grpc/grpc-article.catalog.js';
import { CommandCounterEntity } from './infrastructure/database/postgres/command-counter.entity.js';
import { CommandStatsEntity } from './infrastructure/database/postgres/command-stats.entity.js';
import { CommandEntity } from './infrastructure/database/postgres/command.entity.js';
import { InitialCommands1760000000000 } from './infrastructure/database/postgres/migrations/1760000000000-initial-commands.js';
import { CommandStats1770000000000 } from './infrastructure/database/postgres/migrations/1770000000000-command-stats.js';
import { PostgresCommandRepository } from './infrastructure/database/postgres/postgres-command.repository.js';
import { GrpcCommandNotifier } from './infrastructure/gateway/grpc/grpc-command.notifier.js';
import { grpcClients } from './infrastructure/grpc/grpc-clients.js';
import { GrpcTicketSender } from './infrastructure/ticket/grpc/grpc-ticket.sender.js';
import { CommandController } from './presentation/grpc/command.controller.js';

// The only place that picks the implementations: to change database,
// catalogue or ticket service, change its line here. The domain only knows
// the ports
@Module({
  controllers: [CommandController],
  imports: [
    TypeOrmModule.forRoot({
      ...config.database,
      entities: [CommandCounterEntity, CommandEntity, CommandStatsEntity],
      // Run at startup: the schema is always the one of the code
      migrations: [InitialCommands1760000000000, CommandStats1770000000000],
      migrationsRun: true,
      synchronize: false,
      type: 'postgres',
    }),
    ClientsModule.register(grpcClients()),
  ],
  providers: [
    CommandService,
    { provide: ArticleCatalog, useClass: GrpcArticleCatalog },
    { provide: CommandRepository, useClass: PostgresCommandRepository },
    { provide: TicketSender, useClass: GrpcTicketSender },
    { provide: CommandNotifier, useClass: GrpcCommandNotifier },
  ],
})
export class AppModule {}
