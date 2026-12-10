import { Module } from '@nestjs/common';

import { AppModule } from './app.module.js';
import { TicketCallbackClientsModule } from './infrastructure/grpc/ticket-callback-clients.module.js';
import { TicketCallbackService } from './infrastructure/grpc/ticket-callback.service.js';
import { TicketDocumentProcessor } from './infrastructure/jobs/ticket-document.processor.js';

@Module({
  imports: [AppModule, TicketCallbackClientsModule],
  providers: [TicketCallbackService, TicketDocumentProcessor],
})
export class TicketWorkerModule {}
