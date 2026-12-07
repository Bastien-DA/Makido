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
    const stream = this.http.openEventStream(
      `/orders/${encodeURIComponent(reference)}/events`,
    );
    stream.addEventListener('payment', (message: MessageEvent<string>) => {
      const { status } = JSON.parse(message.data) as PaymentEventDto;
      if (status === 'SUCCEEDED') {
        onEvent('PAYMENT_SUCCEEDED');
      } else if (status === 'FAILED') {
        onEvent('PAYMENT_FAILED');
      }
    });
    stream.addEventListener('ticket', () => {
      onEvent('TICKET_READY');
    });

    return () => {
      stream.close();
    };
  }
}
