import { delay } from '@/core/utils/delay';

import type { Order, OrderDraft, OrderEvent } from '../../domain/order';
import type { OrderRepository } from '../../domain/order-repository';

const FIRST_NUMBER = 1047;

export class MockOrderRepository implements OrderRepository {
  private readonly references = new Map<string, string>();

  async create(draft: OrderDraft): Promise<Order> {
    await delay(400);
    const reference =
      this.references.get(draft.idempotencyKey) ??
      String(FIRST_NUMBER + this.references.size).padStart(9, '0');
    this.references.set(draft.idempotencyKey, reference);

    return { reference, totalCents: draft.totalCents };
  }

  subscribe(
    _reference: string,
    onEvent: (event: OrderEvent) => void,
  ): () => void {
    const payment = setTimeout(() => {
      onEvent('PAYMENT_SUCCEEDED');
    }, 2000);
    const ticket = setTimeout(() => {
      onEvent('TICKET_READY');
    }, 3500);

    return () => {
      clearTimeout(payment);
      clearTimeout(ticket);
    };
  }
}
