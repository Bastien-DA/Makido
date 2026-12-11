import type { Job } from 'bullmq';

import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';

import {
  TICKET_DOCUMENTS_QUEUE,
  type TicketDocumentJob,
} from '../../domain/ticket-document-job.js';
import { TicketService } from '../../domain/ticket.service.js';
import { TicketCallbackService } from '../grpc/ticket-callback.service.js';

@Processor(TICKET_DOCUMENTS_QUEUE, { concurrency: 5 })
@Injectable()
export class TicketDocumentProcessor extends WorkerHost {
  private readonly logger = new Logger(TicketDocumentProcessor.name);

  constructor(
    private readonly tickets: TicketService,
    private readonly callbacks: TicketCallbackService,
  ) {
    super();
  }

  async process(job: Job<TicketDocumentJob>): Promise<void> {
    switch (job.data.kind) {
      case 'order-ticket': {
        const ticketUrl = await this.tickets.processTicketDocument(
          job.data.request,
        );
        await this.callbacks.ticketAvailable({
          commandId: job.data.request.idempotencyKey,
          ticketUrl,
        });

        return;
      }
      case 'payment-receipt': {
        const receiptUrl = await this.tickets.processPaymentReceipt(
          job.data.request,
        );
        await this.callbacks.paymentReceiptReady({
          paymentId: job.data.request.paymentId,
          receiptUrl,
        });

        return;
      }
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<TicketDocumentJob> | undefined, error: Error): void {
    if (!job) {
      this.logger.error(`Ticket document job failed: ${error.message}`);

      return;
    }

    this.logger.error(
      `Ticket document job ${job.id} failed on attempt ${job.attemptsMade}: ${error.message}`,
    );
  }
}
