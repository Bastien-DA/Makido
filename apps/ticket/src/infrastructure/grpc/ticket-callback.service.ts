import type {
  CommandServiceClient,
  PaymentServiceClient,
  TicketAvailableRequest,
  TicketReceiptReadyRequest,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import {
  COMMAND_CALLBACK_CLIENT,
  PAYMENT_CALLBACK_CLIENT,
} from './ticket-callback-clients.module.js';

@Injectable()
export class TicketCallbackService implements OnModuleInit {
  private command!: CommandServiceClient;
  private payment!: PaymentServiceClient;

  constructor(
    @Inject(COMMAND_CALLBACK_CLIENT)
    private readonly commandClient: ClientGrpc,
    @Inject(PAYMENT_CALLBACK_CLIENT)
    private readonly paymentClient: ClientGrpc,
  ) {}

  onModuleInit(): void {
    this.command =
      this.commandClient.getService<CommandServiceClient>('CommandService');
    this.payment =
      this.paymentClient.getService<PaymentServiceClient>('PaymentService');
  }

  async ticketAvailable(request: TicketAvailableRequest): Promise<void> {
    await firstValueFrom(
      this.command.ticketAvailable(request).pipe(timeout(10_000)),
    );
  }

  async paymentReceiptReady(request: TicketReceiptReadyRequest): Promise<void> {
    await firstValueFrom(
      this.payment.paymentReceiptReady(request).pipe(timeout(10_000)),
    );
  }
}
