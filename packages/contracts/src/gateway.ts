import type { Observable } from 'rxjs';

export const GATEWAY_SERVICE = 'GatewayService';

export interface PaymentReceiptReadyRequest {
  amount: number;
  currency: string;
  orderId: string;
  paidAt: string;
  paymentId: string;
  receiptUrl: string;
}

export type PaymentReceiptReadyResponse = Record<string, never>;

export interface GatewayServiceClient {
  paymentReceiptReady(
    request: PaymentReceiptReadyRequest,
  ): Observable<PaymentReceiptReadyResponse>;
}
