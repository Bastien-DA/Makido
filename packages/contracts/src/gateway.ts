import type { Observable } from 'rxjs';

export const GATEWAY_SERVICE = 'GatewayService';

export interface PaymentReceiptReadyRequest {
  amount: number;
  currency: string;
  commandId: string;
  paidAt: string;
  paymentId: string;
  receiptUrl: string;
}

export type PaymentReceiptReadyResponse = Record<string, never>;

export interface KitchenCustomization {
  optionName: string;
  quantity: number;
}

export interface KitchenLine {
  name: string;
  quantity: number;
  ingredients: string[];
  customizations: KitchenCustomization[];
}

export interface CommandPaidRequest {
  reference: string;
  shortReference: string;
  createdAt: string;
  items: KitchenLine[];
}

export type CommandPaidResponse = Record<string, never>;

export interface GatewayTicketAvailableRequest {
  reference: string;
  ticketUrl: string;
}

export type GatewayTicketAvailableResponse = Record<string, never>;

export interface ArticleAvailability {
  articleId: string;
  availableStock: number;
}

export interface ArticleAvailabilityChangedRequest {
  articles: ArticleAvailability[];
}

export type ArticleAvailabilityChangedResponse = Record<string, never>;

export interface GatewayServiceClient {
  paymentReceiptReady(
    request: PaymentReceiptReadyRequest,
  ): Observable<PaymentReceiptReadyResponse>;
  commandPaid(request: CommandPaidRequest): Observable<CommandPaidResponse>;
  ticketAvailable(
    request: GatewayTicketAvailableRequest,
  ): Observable<GatewayTicketAvailableResponse>;
  articleAvailabilityChanged(
    request: ArticleAvailabilityChangedRequest,
  ): Observable<ArticleAvailabilityChangedResponse>;
}
