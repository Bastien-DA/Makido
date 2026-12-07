import type { HttpClient } from '@/core/http/http-client';

import type { KitchenCommand } from '../../domain/kitchen-command';
import type {
  KitchenListener,
  KitchenRepository,
} from '../../domain/kitchen-repository';

interface CommandListDto {
  commands: KitchenCommand[];
}

/** Routes to be created in the gateway: see "Cuisine" in apps/spa/README.md */
export class HttpKitchenRepository implements KitchenRepository {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async findToday(signal?: AbortSignal): Promise<KitchenCommand[]> {
    const { commands } = await this.http.get<CommandListDto>(
      '/command/kitchen',
      { signal },
    );

    return commands;
  }

  markReady(reference: string): Promise<KitchenCommand> {
    return this.http.post(
      `/command/${encodeURIComponent(reference)}/ready`,
      {},
    );
  }

  markCollected(reference: string): Promise<KitchenCommand> {
    return this.http.post(
      `/command/${encodeURIComponent(reference)}/collected`,
      {},
    );
  }

  subscribe({ onCommand, onConnectionChange }: KitchenListener): () => void {
    return this.http.listen({
      events: {
        command: (data) => {
          onCommand(data as KitchenCommand);
        },
      },
      onConnectionChange,
      path: '/command/kitchen/events',
    });
  }
}
