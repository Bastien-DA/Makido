export interface OrderLine {
  label: string;
  quantity: number;
  /** In cents: 12.50 EUR is 1250 */
  unitPrice: number;
}

/** Generic order for now: replaced by the MS Commande data once it exists */
export interface Order {
  lines: OrderLine[];
  orderId: string;
}

export interface Ticket {
  createdAt: Date;
  id: string;
  orderId: string;
  /** Object key of the PDF in the tickets bucket */
  s3Key: string;
}

export type NewTicket = Pick<Ticket, 'orderId' | 's3Key'>;

export interface TicketWithPdf {
  pdf: Buffer;
  ticket: Ticket;
}
