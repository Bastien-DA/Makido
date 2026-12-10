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
}

export interface PaymentConfirmedRequest {
  reference: string;
  createdAtUtc: string;
export interface TicketReadyRequest {
  orderId: string;
  ticketUrl: string;
}

export type TicketReadyResponse = Record<string, never>;

export interface FindArticleByIdRequest {
  id: string;
}

export type PaymentConfirmedResponse = Record<string, never>;

export interface TicketAvailableRequest {
  reference: string;
  ticketId: string;
}

export type TicketAvailableResponse = Record<string, never>;

export interface CommandServiceClient {
  createCommand(request: CreateCommandRequest): Observable<CreateCommandResponse>;
  paymentConfirmed(
    request: PaymentConfirmedRequest,
  ): Observable<PaymentConfirmedResponse>;
  ticketAvailable(
    request: TicketAvailableRequest,
  ): Observable<TicketAvailableResponse>;
  getArticles(request: GetArticlesRequest): Observable<GetArticlesResponse>;
  findArticleById(request: FindArticleByIdRequest): Observable<Article>;
  updateArticleAvailability(
    request: UpdateArticleAvailabilityRequest,
  ): Observable<Article>;
  removeArticle(
    request: FindArticleByIdRequest,
  ): Observable<RemoveArticleResponse>;
}
