import { Body, Controller, Post } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import {
  type FinalizeCommandRequest,
  OrdersService,
} from '../domain/services/orders.service.js';

import {
  type FinalizeCommandRequest,
  OrdersService,
} from '../domain/services/orders.service.js';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @GrpcMethod('CommandService', 'FinalizeCommand')
  finalizeCommand(data: FinalizeCommandRequest) {
    return this.ordersService.finalize(data);
  }

  @Post('/webhooks/payment-confirmed')
  paymentConfirmed(
    @Body()
    data: {
      event: string;
      paymentId: string;
      orderId: string;
      status: string;
      payedAt: Date;
    },
  ) {
    return this.ordersService.confirmPayment(
      data.orderId,
      data.payedAt.toString(),
    );
  }

  @GrpcMethod('CommandService', 'TicketReady')
  ticketReady(request: TicketReadyRequest): Promise<void> {
    return this.ordersService.handleTicketReady(request);
  }
}
