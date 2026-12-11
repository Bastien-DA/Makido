import type { ClientGrpc } from '@nestjs/microservices';

import { GATEWAY_SERVICE, type GatewayServiceClient } from '@makido/contracts';
import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import {
  type ArticleAvailability,
  AvailabilityNotifier,
} from '../../domain/ports/availability-notifier.js';

export const GATEWAY_GRPC_CLIENT = 'GATEWAY_GRPC_CLIENT';

@Injectable()
export class GrpcAvailabilityNotifier
  extends AvailabilityNotifier
  implements OnModuleInit
{
  private readonly logger = new Logger(GrpcAvailabilityNotifier.name);
  private gateway!: GatewayServiceClient;

  constructor(
    @Inject(GATEWAY_GRPC_CLIENT) private readonly client: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.gateway =
      this.client.getService<GatewayServiceClient>(GATEWAY_SERVICE);
  }

  async changed(articles: ArticleAvailability[]): Promise<void> {
    if (articles.length === 0) return;
    try {
      await firstValueFrom(
        this.gateway
          .articleAvailabilityChanged({ articles })
          .pipe(timeout(5000)),
      );
    } catch (error) {
      this.logger.warn(
        `Availability of ${String(articles.length)} article(s) not sent: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
