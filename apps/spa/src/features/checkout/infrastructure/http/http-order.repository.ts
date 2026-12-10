import type { HttpClient } from '@/core/http/http-client';

import type { Order, OrderDraft, OrderEvent } from '../../domain/order';
import type { OrderRepository } from '../../domain/order-repository';

/** FinalizeCommandResponse in packages/contracts/proto/command.proto */
interface CreateOrderDto {
  shortReference: string;
}

interface PaymentEventDto {
  status: 'FAILED' | 'PENDING' | 'SUCCEEDED';
}

export class HttpOrderRepository implements OrderRepository {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async create(draft: OrderDraft): Promise<Order> {
    const { shortReference } = await this.http.post<CreateOrderDto>(
      '/orders',
      draft,
    );

    return { reference: shortReference, totalCents: draft.totalCents };
  }

  /**
   * The gateway has to send the current state when the stream opens: the
   * payment is often confirmed while the customer is still on the Stripe page.
   */
  subscribe(
    reference: string,
    onEvent: (event: OrderEvent) => void,
  ): () => void {
    return this.http.listen({
      events: {
        payment: (data) => {
          const { status } = data as PaymentEventDto;
          if (status === 'SUCCEEDED') {
            onEvent('PAYMENT_SUCCEEDED');
          } else if (status === 'FAILED') {
            onEvent('PAYMENT_FAILED');
          }
        },
        ticket: () => {
          onEvent('TICKET_READY');
        },
      },
      path: `/orders/${encodeURIComponent(reference)}/events`,
    });
  }
}
