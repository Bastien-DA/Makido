import type { TicketDocumentJob } from '../ticket-document-job.js';

export abstract class TicketDocumentQueue {
  abstract enqueue(jobId: string, data: TicketDocumentJob): Promise<void>;
}
