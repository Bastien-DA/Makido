import { delay } from '@/core/utils/delay';

import type { PaymentIntent } from '../../domain/payment';
import type { PaymentRepository } from '../../domain/payment-repository';

/** No provider page: the mocked command events confirm the payment */
export class MockPaymentRepository implements PaymentRepository {
  async create(): Promise<PaymentIntent> {
    await delay(300);

    return { redirectUrl: null };
  }

  /** No provider page to leave */
  async cancel(): Promise<void> {
    await delay(0);
  }
}
