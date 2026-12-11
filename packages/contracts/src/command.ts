import type { Observable } from 'rxjs';

import type { RequestedLine } from './article.js';
import type { KitchenLine } from './gateway.js';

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

export interface PaymentFailedRequest {
  reference: string;
  paymentId: string;
}

export type PaymentFailedResponse = Record<string, never>;

export interface TicketAvailableRequest {
  commandId: string;
  ticketUrl: string;
}

export type TicketAvailableResponse = Record<string, never>;

export type KitchenStatus =
  | 'COLLECTED'
  | 'KITCHEN_STATUS_UNSPECIFIED'
  | 'PREPARING'
  | 'READY';

export interface UpdateKitchenStatusRequest {
  reference: string;
  status: KitchenStatus;
}

/** Empty strings for the times not reached */
export interface UpdateKitchenStatusResponse {
  readyAt: string;
  collectedAt: string;
}

export interface KitchenCommand {
  reference: string;
  shortReference: string;
  createdAt: string;
  items: KitchenLine[];
  status: KitchenStatus;
  readyAt: string;
  collectedAt: string;
}

export type ListTodayCommandsRequest = Record<string, never>;

export interface ListTodayCommandsResponse {
  commands: KitchenCommand[];
}

export interface CommandServiceClient {
  createCommand(
    request: CreateCommandRequest,
  ): Observable<CreateCommandResponse>;
  paymentConfirmed(
    request: PaymentConfirmedRequest,
  ): Observable<PaymentConfirmedResponse>;
  paymentFailed(
    request: PaymentFailedRequest,
  ): Observable<PaymentFailedResponse>;
  ticketAvailable(
    request: TicketAvailableRequest,
  ): Observable<TicketAvailableResponse>;
  updateKitchenStatus(
    request: UpdateKitchenStatusRequest,
  ): Observable<UpdateKitchenStatusResponse>;
  listTodayCommands(
    request: ListTodayCommandsRequest,
  ): Observable<ListTodayCommandsResponse>;
}
