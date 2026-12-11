import { status } from '@grpc/grpc-js';
import {
  GATEWAY_SERVICE,
  type PaymentReceiptReadyRequest,
  type PaymentReceiptReadyResponse,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import { CommandService } from '../../command/domain/services/command.service.js';

@Controller()
export class PaymentReceiptController {
  private readonly logger = new Logger(PaymentReceiptController.name);

  constructor(private readonly commandService: CommandService) {}

  @GrpcMethod(GATEWAY_SERVICE, 'PaymentReceiptReady')
  paymentReceiptReady(
    request: PaymentReceiptReadyRequest,
  ): PaymentReceiptReadyResponse {
    if (!isValidRequest(request)) {
      throw rpcError(status.INVALID_ARGUMENT, 'Invalid payment receipt.');
    }

    this.logger.log(
      `Payment receipt ready for ${request.paymentId} (command ${request.commandId})`,
    );
    this.commandService.recordCommandEvent(request.commandId, {
      type: 'receipt',
      data: { receiptUrl: request.receiptUrl },
    });

    return {};
  }
}

function isValidRequest(value: unknown): value is PaymentReceiptReadyRequest {
  if (!isRecord(value)) return false;
  const request = value;
  if (!isValidPaymentId(request.paymentId)) return false;
  if (!isNonEmptyString(request.commandId)) return false;
  if (!isPositiveInt32(request.amount)) return false;
  if (!isCurrencyCode(request.currency)) return false;
  if (!isUtcTimestamp(request.paidAt)) return false;
  if (!isBoundedReceiptUrl(request.receiptUrl)) return false;

  return isValidReceiptUrl(request.receiptUrl, request.paymentId);
}

function isValidPaymentId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveInt32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2 ** 31 - 1
  );
}

function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z]{3}$/i.test(value);
}

function isUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function isBoundedReceiptUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 2048;
}

function isValidReceiptUrl(receiptUrl: string, paymentId: string): boolean {
  let url: URL;
  try {
    url = new URL(receiptUrl);
  } catch {
    return false;
  }
  const token = url.searchParams.get('token');

  return (
    hasSecurePublicProtocol(url) &&
    url.pathname === `/receipts/${paymentId}` &&
    token !== null &&
    token.length > 0 &&
    token.length <= 128
  );
}

function hasSecurePublicProtocol(url: URL): boolean {
  return (
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost')
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
