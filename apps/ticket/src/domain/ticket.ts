import type { CreateTicketRequest } from '@makido/contracts';

export type Command = CreateTicketRequest;

export interface Ticket {
  createdAt: Date;
  id: string;
  commandId: string;
  /** Object key of the PDF in the tickets bucket */
  s3Key: string;
}

export type NewTicket = Pick<Ticket, 'commandId' | 's3Key'>;

export interface PaymentReceipt {
  amount: number;
  currency: string;
  commandId: string;
  paidAt: string;
  paymentId: string;
}
