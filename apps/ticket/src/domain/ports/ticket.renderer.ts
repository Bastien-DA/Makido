import type { Order } from '../ticket.js';

/** Renderer port: turns an order into the PDF of its ticket */
export abstract class TicketRenderer {
  abstract render(order: Order): Promise<Buffer>;
}
