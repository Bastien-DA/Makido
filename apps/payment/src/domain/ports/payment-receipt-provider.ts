import type { Payment } from '../payment.js';

export abstract class PaymentReceiptProvider {
  abstract requestReceipt(payment: Payment): Promise<void>;
}
