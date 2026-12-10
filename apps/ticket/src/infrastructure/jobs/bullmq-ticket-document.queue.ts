import type { Queue } from 'bullmq';

import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';

import { TicketDocumentQueue } from '../../domain/ports/ticket-document-queue.js';
import {
  TICKET_DOCUMENTS_QUEUE,
  type TicketDocumentJob,
} from '../../domain/ticket-document-job.js';
import { InvalidTicketError } from '../../domain/ticket.errors.js';

@Injectable()
export class BullMqTicketDocumentQueue extends TicketDocumentQueue {
  constructor(
    @InjectQueue(TICKET_DOCUMENTS_QUEUE)
    private readonly queue: Queue<TicketDocumentJob>,
  ) {
    super();
  }

  async enqueue(jobId: string, data: TicketDocumentJob): Promise<void> {
    const existing = await this.queue.getJob(jobId);
    if (existing) {
      assertSameJobPayload(existing.data, data);
      if ((await existing.getState()) === 'failed') {
        await existing.retry();
      }

      return;
    }

    const queued = await this.queue.add(data.kind, data, {
      attempts: 5,
      backoff: { delay: 1000, type: 'exponential' },
      jobId,
      removeOnComplete: { age: 604_800, count: 1000 },
      removeOnFail: { age: 2_592_000, count: 10_000 },
    });
    assertSameJobPayload(queued.data, data);
  }
}

function assertSameJobPayload(
  existing: TicketDocumentJob,
  requested: TicketDocumentJob,
): void {
  if (JSON.stringify(existing) !== JSON.stringify(requested)) {
    throw new InvalidTicketError(
      'A document job id cannot be reused with different content',
    );
  }
}
