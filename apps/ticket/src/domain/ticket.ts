import type { CreateTicketRequest } from '@makido/contracts';

export type Order = CreateTicketRequest;

export interface Ticket {
  createdAt: Date;
  id: string;
  orderId: string;
  /** Object key of the PDF in the tickets bucket */
  s3Key: string;
}

export type NewTicket = Pick<Ticket, 'orderId' | 's3Key'>;

export interface PaymentReceipt {
  amount: number;
  currency: string;
  orderId: string;
  paidAt: string;
  paymentId: string;
}
