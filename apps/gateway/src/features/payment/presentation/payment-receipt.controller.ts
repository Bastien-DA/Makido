import { status } from '@grpc/grpc-js';
import {
  GATEWAY_SERVICE,
  type PaymentReceiptReadyRequest,
  type PaymentReceiptReadyResponse,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class PaymentReceiptController {
  private readonly logger = new Logger(PaymentReceiptController.name);

  @GrpcMethod(GATEWAY_SERVICE, 'PaymentReceiptReady')
  paymentReceiptReady(
    request: PaymentReceiptReadyRequest,
  ): PaymentReceiptReadyResponse {
    if (!isValidRequest(request)) {
      throw rpcError(status.INVALID_ARGUMENT, 'Reçu de paiement invalide.');
    }

    this.logger.log(
      `Reçu de paiement reçu pour ${request.paymentId} (commande ${request.orderId})`,
    );

    return {};
  }
}

function isValidRequest(value: unknown): value is PaymentReceiptReadyRequest {
  if (!isRecord(value)) return false;
  const request = value;
  if (
    typeof request.paymentId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(request.paymentId) ||
    typeof request.orderId !== 'string' ||
    request.orderId.trim().length === 0 ||
    typeof request.receiptUrl !== 'string' ||
    typeof request.amount !== 'number' ||
    !Number.isInteger(request.amount) ||
    request.amount <= 0 ||
    typeof request.currency !== 'string' ||
    !/^[a-z]{3}$/i.test(request.currency) ||
    typeof request.paidAt !== 'string' ||
    request.amount > 2 ** 31 - 1 ||
    request.receiptUrl.length > 2048
  ) {
    return false;
  }

  const paidAt = new Date(request.paidAt);
  if (
    Number.isNaN(paidAt.getTime()) ||
    paidAt.toISOString() !== request.paidAt
  ) {
    return false;
  }

  try {
    const url = new URL(request.receiptUrl);

    return (
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' && url.hostname === 'localhost')) &&
      url.pathname === `/receipts/${request.paymentId}` &&
      Boolean(url.searchParams.get('token')) &&
      (url.searchParams.get('token')?.length ?? 0) <= 128
    );
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
