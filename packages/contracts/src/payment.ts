import type { Observable } from 'rxjs';

// TypeScript mirror of proto/payment.proto (fields in camelCase, see the loader options)
export const PAYMENT_SERVICE = 'PaymentService';

<<<<<<< HEAD
export type PaymentStatus =
  'FAILED' | 'PAYMENT_STATUS_UNSPECIFIED' | 'PENDING' | 'SUCCEEDED';

export interface Payment {
=======
export type TransactionStatus =
  'FAILED' | 'PENDING' | 'SUCCEEDED' | 'TRANSACTION_STATUS_UNSPECIFIED';

export interface Transaction {
>>>>>>> 26e78e5 (feat(contracts): add payment grpc contract)
  amount: number;
  createdAt: string;
  currency: string;
  externalId: string;
  id: string;
  orderId: string;
<<<<<<< HEAD
  status: PaymentStatus;
  updatedAt: string;
}

export interface CreatePaymentRequest {
=======
  status: TransactionStatus;
  updatedAt: string;
}

export interface CreateTransactionRequest {
>>>>>>> 26e78e5 (feat(contracts): add payment grpc contract)
  /** In cents: 12.50 EUR is 1250 */
  amount: number;
  /** Lowercase ISO 4217 code, the service default when empty */
  currency: string;
  orderId: string;
}

<<<<<<< HEAD
export interface CreatePaymentResponse {
  payment: Payment;
  /** Hosted payment page the kiosk redirects the customer to, never stored */
  redirectUrl: string;
}

export interface PaymentServiceClient {
  createPayment(
    request: CreatePaymentRequest,
  ): Observable<CreatePaymentResponse>;
=======
export interface CreateTransactionResponse {
  /** Hosted payment page the kiosk redirects the customer to, never stored */
  redirectUrl: string;
  transaction: Transaction;
}

export interface PaymentServiceClient {
  createTransaction(
    request: CreateTransactionRequest,
  ): Observable<CreateTransactionResponse>;
>>>>>>> 26e78e5 (feat(contracts): add payment grpc contract)
}
