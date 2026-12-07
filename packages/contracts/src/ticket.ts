import type { Observable } from 'rxjs';

// TypeScript mirror of proto/ticket.proto (fields in camelCase, see the loader options)
export const TICKET_SERVICE = 'TicketService';

export interface OrderLine {
  label: string;
  quantity: number;
  /** In cents: 12.50 EUR is 1250 */
  unitPrice: number;
}

export interface CreateTicketRequest {
  lines: OrderLine[];
  /** Letters, digits, _ and - only: it is also the PDF object key */
  orderId: string;
}

export interface Ticket {
  createdAt: string;
  id: string;
  orderId: string;
  /** Object key of the PDF in the tickets bucket */
  s3Key: string;
}

export interface CreateTicketResponse {
  ticket: Ticket;
}

export interface GetTicketRequest {
  id: string;
}

export interface GetTicketResponse {
  pdf: Uint8Array;
  ticket: Ticket;
}

export interface TicketServiceClient {
  createTicket(request: CreateTicketRequest): Observable<CreateTicketResponse>;
  getTicket(request: GetTicketRequest): Observable<GetTicketResponse>;
}
