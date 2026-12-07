export type PaymentMethod = 'APPLE_PAY' | 'CARD' | 'CASH' | 'GOOGLE_PAY';

export interface PaymentIntent {
  /** Page of the provider where the customer pays, null when there is none */
  redirectUrl: null | string;
}
