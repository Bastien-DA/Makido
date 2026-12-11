import { delay } from '@/core/utils/delay';

import type { Command, CommandDraft, CommandEvent } from '../../domain/command';
import type { CommandRepository } from '../../domain/command-repository';

const FIRST_NUMBER = 1047;

export class MockCommandRepository implements CommandRepository {
  private readonly references = new Map<string, string>();

  async create(draft: CommandDraft): Promise<Command> {
    await delay(400);
    const reference =
      this.references.get(draft.idempotencyKey) ??
      String(FIRST_NUMBER + this.references.size).padStart(9, '0');
    this.references.set(draft.idempotencyKey, reference);

    return {
      reference: `2026-01-15-${reference}`,
      shortReference: reference,
      totalCents: draft.totalCents,
    };
  }

  subscribe(
    _reference: string,
    onEvent: (event: CommandEvent) => void,
  ): () => void {
    const payment = setTimeout(() => {
      onEvent({ type: 'PAYMENT_CONFIRMED' });
    }, 2000);
    const ticket = setTimeout(() => {
      // No document server in mock mode: the buttons stay hidden
      onEvent({ type: 'TICKET_READY', url: '' });
    }, 3500);

    return () => {
      clearTimeout(payment);
      clearTimeout(ticket);
    };
  }
}
