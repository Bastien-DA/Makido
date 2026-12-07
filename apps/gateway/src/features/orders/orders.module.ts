import { Module } from '@nestjs/common';

import { CommandClientModule } from '../../core/command-client.module.js';
import { ordersProviders } from './di/orders.provider.js';
import { OrdersController } from './presentation/orders.controller.js';

@Module({
  imports: [CommandClientModule],
  controllers: [OrdersController],
  providers: ordersProviders,
})
export class OrdersModule {}
