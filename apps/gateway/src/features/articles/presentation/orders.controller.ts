import type { FinalizeCommandRequest, FinalizeCommandResponse } from '@makido/contracts';
import { BadRequestException, Body, Controller, Post } from '@nestjs/common';

import { OrdersService } from '../domain/services/orders.service.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 4294967295;
}

function isFinalizeRequest(value: unknown): value is FinalizeCommandRequest {
  return (
    isRecord(value) &&
    typeof value.idempotencyKey === 'string' &&
    value.idempotencyKey.trim().length > 0 &&
    value.idempotencyKey.length <= 200 &&
    typeof value.totalCents === 'string' &&
    /^(0|[1-9]\d*)$/.test(value.totalCents) &&
    Number.isSafeInteger(Number(value.totalCents)) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item.articleId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.articleId) &&
        isPositiveInt(item.quantity) &&
        Array.isArray(item.customizations) &&
        item.customizations.every(
          (selection: unknown) =>
            isRecord(selection) &&
            typeof selection.groupId === 'string' &&
            selection.groupId.length > 0 &&
            typeof selection.optionId === 'string' &&
            selection.optionId.length > 0 &&
            isPositiveInt(selection.quantity) &&
            typeof selection.includedQuantity === 'number' &&
            Number.isInteger(selection.includedQuantity) &&
            selection.includedQuantity >= 0 &&
            selection.includedQuantity <= selection.quantity,
        ),
    )
  );
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('finalize')
  finalize(@Body() body: unknown): Promise<FinalizeCommandResponse> {
    if (!isFinalizeRequest(body)) {
      throw new BadRequestException('La commande est invalide.');
    }

    return this.ordersService.finalize(body);
  }
}
