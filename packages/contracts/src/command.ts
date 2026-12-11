import type { Observable } from 'rxjs';

import type { RequestedLine } from './article.js';

export const COMMAND_SERVICE = 'CommandService';

export interface CreateCommandRequest {
  idempotencyKey: string;
  items: RequestedLine[];
  totalCents: string;
}

export interface CreateCommandResponse {
  shortReference: string;
  reference: string;
}

export interface PaymentConfirmedRequest {
  reference: string;
  createdAtUtc: string;
  amount: number;
  paymentId: string;
}

export type PaymentConfirmedResponse = Record<string, never>;

export interface TicketAvailableRequest {
  commandId: string;
  ticketUrl: string;
}

export type TicketAvailableResponse = Record<string, never>;

export interface CommandServiceClient {
  createCommand(
    request: CreateCommandRequest,
  ): Observable<CreateCommandResponse>;
  paymentConfirmed(
    request: PaymentConfirmedRequest,
  ): Observable<PaymentConfirmedResponse>;
  ticketAvailable(
    request: TicketAvailableRequest,
  ): Observable<TicketAvailableResponse>;
}
