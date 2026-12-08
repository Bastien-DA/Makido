import { Body, Controller, Post } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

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
  paymentSettled(@Body() event: unknown): Promise<void> {
    return this.ordersService.handlePaymentSettled(event);
  }
}
