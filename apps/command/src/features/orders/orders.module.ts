import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { GrpcClientsModule, TicketGrpcClient } from '../../core/grpc/index.js';
import { ordersProviders } from './di/orders.provider.js';
import { OrderCounter } from './entities/order-counter.entity.js';
import { Order } from './entities/order.entity.js';
import { PaymentEventReceipt } from './entities/payment-event-receipt.entity.js';
import { OrdersController } from './presentation/orders.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderCounter, PaymentEventReceipt]),
    GrpcClientsModule,
  ],
  controllers: [OrdersController],
  providers: [...ordersProviders, TicketGrpcClient],
})
export class OrdersModule {}
