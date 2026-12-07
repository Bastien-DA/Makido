import type { NewTicket, Ticket } from '../ticket.js';

export abstract class TicketRepository {
  /**
   * Saves the ticket unless its order already has one, and returns the stored
   * ticket either way: two calls at the same time keep a single ticket
   */
  abstract createOnce(data: NewTicket): Promise<Ticket>;

  abstract findById(id: string): Promise<Ticket | undefined>;

  abstract findByOrderId(orderId: string): Promise<Ticket | undefined>;
}
