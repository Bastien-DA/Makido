import type { Command } from './command';
import type { PaymentIntent, PaymentMethod } from './payment';

export interface PaymentRepository {
  create(command: Command, method: PaymentMethod): Promise<PaymentIntent>;
}
