import type { CommandServiceClient } from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { status } from '@grpc/grpc-js';
import { COMMAND_SERVICE } from '@makido/contracts';
import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import type { Payment } from '../../domain/payment.js';

import { PaymentNotifier } from '../../domain/ports/payment-notifier.js';
import { COMMAND_SERVICE_CLIENT } from './payment-grpc-clients.module.js';

/** Replaying them cannot help: the command refuses this payment for good */
const FINAL_REFUSALS = new Set<number>([
  status.FAILED_PRECONDITION,
  status.INVALID_ARGUMENT,
  status.NOT_FOUND,
]);

@Injectable()
export class GrpcCommandPaymentNotifier
  extends PaymentNotifier
  implements OnModuleInit
{
  private readonly logger = new Logger(GrpcCommandPaymentNotifier.name);
  private commandService!: CommandServiceClient;

  constructor(
    @Inject(COMMAND_SERVICE_CLIENT) private readonly grpcClient: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.commandService =
      this.grpcClient.getService<CommandServiceClient>(COMMAND_SERVICE);
  }

  /** Throws when the command service is unreachable: the provider callback is then replayed */
  async paymentSettled(payment: Payment): Promise<void> {
    if (payment.status !== 'SUCCEEDED') {
      this.logger.warn(
        `Payment ${payment.id} of command ${payment.commandId} is ${payment.status}`,
      );

      return;
    }

    try {
      await firstValueFrom(
        this.commandService
          .paymentConfirmed({
            amount: payment.amount,
            createdAtUtc: payment.updatedAt.toISOString(),
            paymentId: payment.id,
            reference: payment.commandId,
          })
          .pipe(timeout(10_000)),
      );
    } catch (error) {
      if (!isFinalRefusal(error)) throw error;
      this.logger.error(
        `Command ${payment.commandId} refused payment ${payment.id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

function isFinalRefusal(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'number' &&
    FINAL_REFUSALS.has(error.code)
  );
}
