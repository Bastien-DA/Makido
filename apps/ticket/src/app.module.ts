import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { config } from './config.js';
import { TicketDocumentQueue } from './domain/ports/ticket-document-queue.js';
import { TicketRenderer } from './domain/ports/ticket.renderer.js';
import { TicketRepository } from './domain/ports/ticket.repository.js';
import { TicketStorage } from './domain/ports/ticket.storage.js';
import { validateReceiptLinkConfig } from './domain/receipt-link.js';
import { TICKET_DOCUMENTS_QUEUE } from './domain/ticket-document-job.js';
import { TicketService } from './domain/ticket.service.js';
import { MongoTicketRepository } from './infrastructure/database/mongo/mongo-ticket.repository.js';
import {
  MongoTicket,
  MongoTicketSchema,
} from './infrastructure/database/mongo/ticket.schema.js';
import { BullMqTicketDocumentQueue } from './infrastructure/jobs/bullmq-ticket-document.queue.js';
import { PdfkitTicketRenderer } from './infrastructure/renderer/pdfkit/pdfkit-ticket.renderer.js';
import { S3TicketStorage } from './infrastructure/storage/s3/s3-ticket.storage.js';
import { TicketController } from './presentation/grpc/ticket.controller.js';
import { ReceiptController } from './presentation/http/receipt.controller.js';
import { TicketDocumentController } from './presentation/http/ticket-document.controller.js';

validateReceiptLinkConfig();

// The only place that picks the implementations: to change database, storage
// or PDF library, change its line here. The domain only knows the ports
@Module({
  controllers: [ReceiptController, TicketController, TicketDocumentController],
  imports: [
    BullModule.forRoot({
      connection: redisConnection(),
    }),
    BullModule.registerQueue({ name: TICKET_DOCUMENTS_QUEUE }),
    MongooseModule.forRoot(config.mongoUrl, { dbName: 'ticket' }),
    MongooseModule.forFeature([
      { name: MongoTicket.name, schema: MongoTicketSchema },
    ]),
  ],
  providers: [
    TicketService,
    { provide: TicketRenderer, useClass: PdfkitTicketRenderer },
    { provide: TicketRepository, useClass: MongoTicketRepository },
    { provide: TicketStorage, useClass: S3TicketStorage },
    { provide: TicketDocumentQueue, useClass: BullMqTicketDocumentQueue },
  ],
  exports: [TicketService],
})
export class AppModule {}

function redisConnection() {
  const url = new URL(config.redisUrl);
  if (url.protocol !== 'redis:' && url.protocol !== 'rediss:') {
    throw new Error('TICKET_REDIS_URL must use redis:// or rediss://');
  }

  const database = url.pathname.slice(1);
  const db = database ? Number(database) : 0;
  if (!Number.isSafeInteger(db) || db < 0) {
    throw new Error('TICKET_REDIS_URL database must be a non-negative integer');
  }

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 6379,
    username: url.username ? decodeURIComponent(url.username) : undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    db,
    ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
  };
}
