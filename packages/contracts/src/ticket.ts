import type { Observable } from 'rxjs';

// TypeScript mirror of proto/ticket.proto (fields in camelCase, see the loader options)
export const TICKET_SERVICE = 'TicketService';

export interface TicketCustomization {
  groupName: string;
  optionName: string;
  quantity: number;
  includedQuantity: number;
}

export interface TicketLine {
  name: string;
  quantity: number;
  /** In cents: 12.50 EUR is 1250; encoded as an int32 by the proto. */
  unitPrice: number;
  customizations: TicketCustomization[];
}

export interface CreateTicketRequest {
  reference: string;
  createdAtUtc: string;
  shortReference: string;
  items: TicketLine[];
  idempotencyKey: string;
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
  ticket: Ticket;
}

export interface TicketServiceClient {
  createTicket(request: CreateTicketRequest): Observable<CreateTicketResponse>;
  getTicket(request: GetTicketRequest): Observable<GetTicketResponse>;
}
