import type { Order } from './order';
import type { PaymentIntent, PaymentMethod } from './payment';

export interface PaymentRepository {
  create(order: Order, method: PaymentMethod): Promise<PaymentIntent>;
}
