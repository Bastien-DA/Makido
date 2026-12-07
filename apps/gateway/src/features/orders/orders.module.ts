import { Module } from '@nestjs/common';

import { CommandClientModule } from '../../core/command-client.module.js';
import { OrdersService } from './domain/services/orders.service.js';
import { OrdersController } from './presentation/orders.controller.js';

@Module({
  imports: [CommandClientModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
