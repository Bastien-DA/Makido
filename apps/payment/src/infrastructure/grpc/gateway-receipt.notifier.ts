import type {
  GatewayServiceClient,
  PaymentReceiptReadyRequest,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import type { Payment } from '../../domain/payment.js';

import { GatewayReceiptNotifier } from '../../domain/ports/gateway-receipt-notifier.js';
import { GATEWAY_SERVICE_CLIENT } from './payment-grpc-clients.module.js';

@Injectable()
export class GrpcGatewayReceiptNotifier
  extends GatewayReceiptNotifier
  implements OnModuleInit
{
  private gatewayService!: GatewayServiceClient;

  constructor(
    @Inject(GATEWAY_SERVICE_CLIENT) private readonly grpcClient: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.gatewayService =
      this.grpcClient.getService<GatewayServiceClient>('GatewayService');
  }

  async receiptReady(payment: Payment, receiptUrl: string): Promise<void> {
    const request: PaymentReceiptReadyRequest = {
      paymentId: payment.id,
      commandId: payment.commandId,
      receiptUrl,
      amount: payment.amount,
      currency: payment.currency,
      paidAt: payment.updatedAt.toISOString(),
    };
    await firstValueFrom(
      this.gatewayService.paymentReceiptReady(request).pipe(timeout(10_000)),
    );
  }
}
