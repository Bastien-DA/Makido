import type { HttpClient } from '@/core/http/http-client';

import type { Order } from '../../domain/order';
import type { PaymentIntent, PaymentMethod } from '../../domain/payment';
import type { PaymentRepository } from '../../domain/payment-repository';

/** CreatePaymentResponse in packages/contracts/proto/payment.proto */
interface CreatePaymentDto {
  /** Empty when there is no page: gRPC has no null */
  redirectUrl: string;
}

export class HttpPaymentRepository implements PaymentRepository {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async create(order: Order, method: PaymentMethod): Promise<PaymentIntent> {
    const { redirectUrl } = await this.http.post<CreatePaymentDto>(
      '/payments',
      {
        amount: order.totalCents,
        currency: 'eur',
        method,
        orderId: order.reference,
      },
    );

    return { redirectUrl: redirectUrl || null };
  }
}
