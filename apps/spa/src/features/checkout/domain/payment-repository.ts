import type { Command } from './command';
import type { PaymentIntent, PaymentMethod } from './payment';

export interface PaymentRepository {
  create(command: Command, method: PaymentMethod): Promise<PaymentIntent>;
  /** The customer left the provider page: its stock goes back to the shelf */
  cancel(command: Command): Promise<void>;
}
