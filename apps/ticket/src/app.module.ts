import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { config } from './config.js';
import { TicketRenderer } from './domain/ports/ticket.renderer.js';
import { TicketRepository } from './domain/ports/ticket.repository.js';
import { TicketStorage } from './domain/ports/ticket.storage.js';
import { TicketService } from './domain/ticket.service.js';
import { MongoTicketRepository } from './infrastructure/database/mongo/mongo-ticket.repository.js';
import {
  MongoTicket,
  MongoTicketSchema,
} from './infrastructure/database/mongo/ticket.schema.js';
import { PdfkitTicketRenderer } from './infrastructure/renderer/pdfkit/pdfkit-ticket.renderer.js';
import { S3TicketStorage } from './infrastructure/storage/s3/s3-ticket.storage.js';
import { TicketController } from './presentation/grpc/ticket.controller.js';
import { ReceiptController } from './presentation/http/receipt.controller.js';

// The only place that picks the implementations: to change database, storage
// or PDF library, change its line here. The domain only knows the ports
@Module({
  controllers: [ReceiptController, TicketController],
  imports: [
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
  ],
})
export class AppModule {}
