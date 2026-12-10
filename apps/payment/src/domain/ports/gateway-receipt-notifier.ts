import type { Payment } from '../payment.js';

export abstract class GatewayReceiptNotifier {
  abstract receiptReady(payment: Payment, receiptUrl: string): Promise<void>;
}
