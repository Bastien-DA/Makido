import type { HttpClient } from '@/core/http/http-client';

import type { Command } from '../../domain/command';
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

  async create(
    command: Command,
    method: PaymentMethod,
  ): Promise<PaymentIntent> {
    const { redirectUrl } = await this.http.post<CreatePaymentDto>(
      '/payments',
      {
        amount: command.totalCents,
        currency: 'eur',
        method,
        commandId: command.reference,
      },
    );

    return { redirectUrl: redirectUrl || null };
  }

  async cancel(command: Command): Promise<void> {
    await this.http.post('/payments/cancel', { commandId: command.reference });
  }
}
