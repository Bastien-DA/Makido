import type {
  CommandPaidRequest,
  GatewayServiceClient,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { GATEWAY_SERVICE } from '@makido/contracts';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, type Observable, timeout } from 'rxjs';

import type { Command } from '../../../domain/command.js';

import { ServiceUnavailableError } from '../../../domain/command.errors.js';
import { CommandNotifier } from '../../../domain/ports/command-notifier.js';
import { GATEWAY_GRPC_CLIENT } from '../../grpc/grpc-clients.js';

const TIMEOUT_MS = 5000;

@Injectable()
export class GrpcCommandNotifier
  extends CommandNotifier
  implements OnModuleInit
{
  private gatewayService!: GatewayServiceClient;

  constructor(
    @Inject(GATEWAY_GRPC_CLIENT) private readonly client: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.gatewayService =
      this.client.getService<GatewayServiceClient>(GATEWAY_SERVICE);
  }

  async commandPaid(command: Command): Promise<void> {
    const request: CommandPaidRequest = {
      createdAt: command.createdAt.toISOString(),
      items: command.items.map(
        ({ customizations, ingredients, name, quantity }) => ({
          customizations: customizations.map(({ optionName, quantity }) => ({
            optionName,
            quantity,
          })),
          ingredients,
          name,
          quantity,
        }),
      ),
      reference: command.reference,
      shortReference: command.shortReference,
    };
    await call(this.gatewayService.commandPaid(request));
  }

  async ticketAvailable(command: Command, ticketUrl: string): Promise<void> {
    await call(
      this.gatewayService.ticketAvailable({
        reference: command.reference,
        ticketUrl,
      }),
    );
  }
}

async function call<T>(request: Observable<T>): Promise<T> {
  try {
    return await firstValueFrom(request.pipe(timeout(TIMEOUT_MS)));
  } catch (error) {
    throw new ServiceUnavailableError(
      `Gateway failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
