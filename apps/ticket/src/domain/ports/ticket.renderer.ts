import type { Order, PaymentReceipt } from '../ticket.js';

/** Renderer port: turns order or payment data into a thermal PDF document */
export abstract class TicketRenderer {
  abstract render(order: Order): Promise<Buffer>;
  abstract renderPaymentReceipt(receipt: PaymentReceipt): Promise<Buffer>;
}
