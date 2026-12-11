import type { HttpClient } from '@/core/http/http-client';

import type { Command, CommandDraft, CommandEvent } from '../../domain/command';
import type { CommandRepository } from '../../domain/command-repository';

/** CreateCommandResponse in packages/contracts/proto/command.proto */
interface CreateCommandDto {
  reference: string;
  shortReference: string;
}

interface PaymentEventDto {
  status: 'FAILED' | 'PENDING' | 'SUCCEEDED';
}

interface TicketEventDto {
  ticketUrl: string;
}

interface ReceiptEventDto {
  receiptUrl: string;
}

export class HttpCommandRepository implements CommandRepository {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async create(draft: CommandDraft): Promise<Command> {
    const { reference, shortReference } =
      await this.http.post<CreateCommandDto>('/command', draft);

    return { reference, shortReference, totalCents: draft.totalCents };
  }

  /**
   * The gateway has to send the current state when the stream opens: the
   * payment is often confirmed while the customer is still on the Stripe page.
   */
  subscribe(
    reference: string,
    onEvent: (event: CommandEvent) => void,
  ): () => void {
    return this.http.listen({
      events: {
        payment: (data) => {
          const { status } = data as PaymentEventDto;
          if (status === 'PENDING') {
            onEvent({ type: 'PAYMENT_PENDING' });
          }
          if (status === 'SUCCEEDED') {
            onEvent({ type: 'PAYMENT_CONFIRMED' });
          }
        },
        receipt: (data) => {
          onEvent({
            type: 'RECEIPT_READY',
            url: (data as ReceiptEventDto).receiptUrl,
          });
        },
        ticket: (data) => {
          onEvent({
            type: 'TICKET_READY',
            url: (data as TicketEventDto).ticketUrl,
          });
        },
      },
      path: `/command/${encodeURIComponent(reference)}/events`,
    });
  }
}
