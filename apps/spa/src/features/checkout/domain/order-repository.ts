import type { Order, OrderDraft, OrderEvent } from './order';

export interface OrderRepository {
  create(draft: OrderDraft): Promise<Order>;
  /** Payment and ticket updates. Returns the function that stops listening */
  subscribe(
    reference: string,
    onEvent: (event: OrderEvent) => void,
  ): () => void;
}
