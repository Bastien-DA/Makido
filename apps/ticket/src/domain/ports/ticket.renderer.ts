import type { Command, PaymentReceipt } from '../ticket.js';

/** Renderer port: turns command or payment data into a thermal PDF document */
export abstract class TicketRenderer {
  abstract render(command: Command): Promise<Buffer>;
  abstract renderPaymentReceipt(receipt: PaymentReceipt): Promise<Buffer>;
}
