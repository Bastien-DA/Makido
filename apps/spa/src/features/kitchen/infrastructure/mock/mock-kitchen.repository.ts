import { delay } from '@/core/utils/delay';

import type {
  KitchenListener,
  KitchenRepository,
} from '../../domain/kitchen-repository';

import {
  commandsAtStep,
  type KitchenCommand,
} from '../../domain/kitchen-command';
import { createMockCommand, createMockService } from './kitchen-commands.mock';

const LATENCY_MS = 250;
const NEW_COMMAND_EVERY_MS = 20_000;
/** Commands stop coming when nobody handles them */
const MAX_PREPARING = 8;

export class MockKitchenRepository implements KitchenRepository {
  private commands = createMockService(Date.now());

  async findToday(): Promise<KitchenCommand[]> {
    await delay(LATENCY_MS);

    return this.commands;
  }

  markReady(reference: string): Promise<KitchenCommand> {
    return this.update(reference, {
      readyAt: new Date().toISOString(),
      status: 'READY',
    });
  }

  markCollected(reference: string): Promise<KitchenCommand> {
    return this.update(reference, {
      collectedAt: new Date().toISOString(),
      status: 'COLLECTED',
    });
  }

  subscribe({ onCommand }: KitchenListener): () => void {
    const timer = setInterval(() => {
      if (commandsAtStep(this.commands, 'PREPARING').length < MAX_PREPARING) {
        const command = createMockCommand(this.commands.length, Date.now());
        this.commands = [...this.commands, command];
        onCommand(command);
      }
    }, NEW_COMMAND_EVERY_MS);

    return () => {
      clearInterval(timer);
    };
  }

  private async update(
    reference: string,
    changes: Partial<KitchenCommand>,
  ): Promise<KitchenCommand> {
    await delay(LATENCY_MS);
    const command = this.commands.find((item) => item.reference === reference);
    if (!command) {
      throw new Error(`Commande introuvable : ${reference}`);
    }
    const updated = { ...command, ...changes };
    this.commands = this.commands.map((item) =>
      item === command ? updated : item,
    );

    return updated;
  }
}
