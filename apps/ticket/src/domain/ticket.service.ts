import { Injectable } from '@nestjs/common';

import type { Order, Ticket, TicketWithPdf } from './ticket.js';

import { TicketRenderer } from './ports/ticket.renderer.js';
import { TicketRepository } from './ports/ticket.repository.js';
import { TicketStorage } from './ports/ticket.storage.js';
import { InvalidTicketError, TicketNotFoundError } from './ticket.errors.js';

@Injectable()
export class TicketService {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly storage: TicketStorage,
    private readonly renderer: TicketRenderer,
  ) {}

  /**
   * One ticket per order: called again for the same order, returns the
   * existing ticket without generating a new PDF
   */
  async createTicket(request: Order): Promise<Ticket> {
    const order = validate(request);

    const existing = await this.tickets.findByOrderId(order.orderId);
    if (existing) return existing;

    // The PDF is stored before the ticket is saved: a ticket never points to a
    // missing file. Keyed by order, a retry after a crash overwrites the same
    // file instead of leaving an orphan
    const s3Key = `${order.orderId}.pdf`;
    await this.storage.save(s3Key, await this.renderer.render(order));

    return this.tickets.createOnce({ orderId: order.orderId, s3Key });
  }

  async getTicket(id: string): Promise<TicketWithPdf> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw new TicketNotFoundError(`Ticket ${id} not found`);

    return { pdf: await this.storage.read(ticket.s3Key), ticket };
  }
}

function validate({ lines, orderId }: Order): Order {
  const cleanOrderId = orderId.trim();
  // Also the object key in S3: nothing that could act as a path
  if (!/^[\w-]+$/.test(cleanOrderId)) {
    throw new InvalidTicketError(
      'orderId is required and may only contain letters, digits, _ and -',
    );
  }

  if (lines.length === 0) throw new InvalidTicketError('lines are required');

  const cleanLines = lines.map(({ label, quantity, unitPrice }) => {
    const cleanLabel = label.trim();
    if (!cleanLabel) throw new InvalidTicketError('label is required');
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new InvalidTicketError('quantity must be a positive integer');
    }
    if (!Number.isInteger(unitPrice) || unitPrice < 0) {
      throw new InvalidTicketError('unitPrice must be a number of cents');
    }

    return { label: cleanLabel, quantity, unitPrice };
  });

  return { lines: cleanLines, orderId: cleanOrderId };
}
