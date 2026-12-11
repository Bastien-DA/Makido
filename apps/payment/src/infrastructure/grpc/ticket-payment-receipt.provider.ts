import type {
  CreatePaymentReceiptRequest,
  TicketServiceClient,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import type { Payment } from '../../domain/payment.js';

import { PaymentReceiptProvider } from '../../domain/ports/payment-receipt-provider.js';
import { TICKET_SERVICE_CLIENT } from './payment-grpc-clients.module.js';

@Injectable()
export class TicketPaymentReceiptProvider
  extends PaymentReceiptProvider
  implements OnModuleInit
{
  private ticketService!: TicketServiceClient;

  constructor(
    @Inject(TICKET_SERVICE_CLIENT) private readonly grpcClient: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.ticketService =
      this.grpcClient.getService<TicketServiceClient>('TicketService');
  }

  async requestReceipt(payment: Payment): Promise<void> {
    const request: CreatePaymentReceiptRequest = {
      paymentId: payment.id,
      commandId: payment.commandId,
      amount: payment.amount,
      currency: payment.currency,
      paidAt: payment.updatedAt.toISOString(),
    };
    const response = await firstValueFrom(
      this.ticketService.createPaymentReceipt(request).pipe(timeout(10_000)),
    );
    if (!response.accepted || !response.jobId) {
      throw new Error('Ticket service did not accept the receipt job');
    }
  }
}
