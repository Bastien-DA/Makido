import type { Payment } from '../payment.js';

export abstract class PaymentReceiptProvider {
  abstract createReceipt(payment: Payment): Promise<string>;
}
