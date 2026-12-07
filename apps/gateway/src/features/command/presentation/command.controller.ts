import type {
  FinalizeCommandRequest,
  FinalizeCommandResponse,
  RequestedCustomization,
  RequestedLine,
} from '@makido/contracts';
import { BadRequestException, Body, Controller, Post } from '@nestjs/common';

import { CommandService } from '../domain/services/command.service.js';

const ARTICLE_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveUint32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 4294967295
  );
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isSafeTotalCents(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^(0|[1-9]\d*)$/.test(value) &&
    Number.isSafeInteger(Number(value))
  );
}

function isRequestedCustomization(
  value: unknown,
): value is RequestedCustomization {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.groupId) &&
    isNonEmptyString(value.optionId) &&
    isPositiveUint32(value.quantity) &&
    isNonNegativeInteger(value.includedQuantity) &&
    value.includedQuantity <= value.quantity
  );
}

function isRequestedLine(value: unknown): value is RequestedLine {
  if (!isRecord(value)) return false;

  return (
    typeof value.articleId === 'string' &&
    ARTICLE_ID_PATTERN.test(value.articleId) &&
    isPositiveUint32(value.quantity) &&
    Array.isArray(value.customizations) &&
    value.customizations.every(isRequestedCustomization)
  );
}

function isFinalizeRequest(value: unknown): value is FinalizeCommandRequest {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.idempotencyKey) &&
    value.idempotencyKey.length <= 200 &&
    isSafeTotalCents(value.totalCents) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isRequestedLine)
  );
}

@Controller('command')
export class CommandController {
  constructor(private readonly commandService: CommandService) {}

  @Post('finalize')
  finalize(@Body() body: unknown): Promise<FinalizeCommandResponse> {
    if (!isFinalizeRequest(body)) {
      throw new BadRequestException('La commande est invalide.');
    }

    return this.commandService.finalize(body);
  }
}
