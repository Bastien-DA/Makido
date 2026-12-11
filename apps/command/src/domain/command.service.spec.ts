import { describe, expect, it, vi } from 'vitest';

import type { Command, KitchenStatus, NewCommand } from './command.js';
import type {
  CatalogValidation,
  StockShortage,
} from './ports/article-catalog.js';

import {
  ArticleNotFoundError,
  CatalogMismatchError,
  CommandNotFoundError,
  CommandStatusError,
  IdempotencyConflictError,
  InvalidCommandError,
  OutOfStockError,
} from './command.errors.js';
import { NO_STATS } from './command.js';
import { CommandService } from './command.service.js';
import { ArticleCatalog } from './ports/article-catalog.js';
import { CommandNotifier } from './ports/command-notifier.js';
import { CommandRepository } from './ports/command.repository.js';
import { TicketSender } from './ports/ticket-sender.js';

const PAID_AT = '2026-01-15T12:01:00.000Z';
const BURGER_ID = '11111111-1111-4111-8111-111111111101';

const burgerLine = {
  articleId: BURGER_ID,
  name: 'Classic Cheese Burger',
  quantity: 2,
  unitPrice: 750,
  ingredients: ['pain', 'steak'],
  customizations: [],
};

class InMemoryCommandRepository extends CommandRepository {
  readonly commands: Command[] = [];

  findByIdempotencyKey(key: string): Promise<Command | undefined> {
    return Promise.resolve(
      this.commands.find((command) => command.idempotencyKey === key),
    );
  }

  createOnce(data: NewCommand): Promise<Command> {
    const shortReference = String(this.commands.length + 1).padStart(9, '0');
    const command: Command = {
      ...data,
      createdAt: new Date('2026-01-15T12:00:00.000Z'),
      id: `command-${shortReference}`,
      paymentConfirmed: false,
      reference: `2026-01-15-${shortReference}`,
      shortReference,
      stats: NO_STATS,
      ticketSent: false,
    };
    this.commands.push(command);

    return Promise.resolve(command);
  }

  findByReference(reference: string): Promise<Command> {
    const command = this.commands.find(
      (candidate) => candidate.reference === reference,
    );

    return command
      ? Promise.resolve(command)
      : Promise.reject(new CommandNotFoundError(reference));
  }

  findById(id: string): Promise<Command> {
    const command = this.commands.find((candidate) => candidate.id === id);

    return command
      ? Promise.resolve(command)
      : Promise.reject(new CommandNotFoundError(id));
  }

  findPaidSince(since: Date): Promise<Command[]> {
    return Promise.resolve(
      this.commands.filter(
        ({ stats }) => stats.paidAt && stats.paidAt >= since,
      ),
    );
  }

  markPaymentConfirmed(id: string, paidAt: Date): Promise<void> {
    this.update(id, { paymentConfirmed: true }, { paidAt });

    return Promise.resolve();
  }

  markTicketSent(id: string, at: Date): Promise<void> {
    this.update(id, { ticketSent: true }, { ticketSentAt: at });

    return Promise.resolve();
  }

  recordKitchenStatus(
    id: string,
    status: Exclude<KitchenStatus, 'PREPARING'>,
    at: Date,
  ): Promise<void> {
    const field = status === 'READY' ? 'readyAt' : 'collectedAt';
    this.update(id, {}, { [field]: at });

    return Promise.resolve();
  }

  private update(
    id: string,
    changes: Partial<Command>,
    stats: Partial<Command['stats']> = {},
  ): void {
    const command = this.commands.find((candidate) => candidate.id === id);
    if (command) {
      Object.assign(command, changes, {
        stats: { ...command.stats, ...stats },
      });
    }
  }
}

function confirmed(): Promise<boolean> {
  return Promise.resolve(true);
}

function sent(): Promise<void> {
  return Promise.resolve();
}

/** Knows one burger at 7.50, the article service validating as it would */
class FakeCatalog extends ArticleCatalog {
  shortages: StockShortage[] = [];

  readonly reserveStock = vi.fn(sent);

  readonly releaseStock = vi.fn(sent);

  readonly confirmStock = vi.fn(confirmed);

  readonly validateCommand = vi.fn(
    (
      items: { articleId: string }[],
      totalCents: string,
    ): Promise<CatalogValidation> => {
      if (items.some(({ articleId }) => articleId !== BURGER_ID)) {
        return Promise.reject(new ArticleNotFoundError('Article not found'));
      }

      return Promise.resolve({
        invalidItems: this.shortages,
        items: [burgerLine],
        totalCents: '1500',
        valid: this.shortages.length === 0 && totalCents === '1500',
      });
    },
  );
}

class FakeTicketSender extends TicketSender {
  readonly send = vi.fn(sent);
}

class FakeCommandNotifier extends CommandNotifier {
  readonly commandPaid = vi.fn(sent);

  readonly ticketAvailable = vi.fn(sent);
}

function setup() {
  const commands = new InMemoryCommandRepository();
  const catalog = new FakeCatalog();
  const tickets = new FakeTicketSender();
  const notifier = new FakeCommandNotifier();

  return {
    catalog,
    commands,
    notifier,
    service: new CommandService(commands, catalog, tickets, notifier),
    tickets,
  };
}

const request = (key = 'key-1') => ({
  idempotencyKey: key,
  items: [{ articleId: BURGER_ID, quantity: 2, customizations: [] }],
  totalCents: '1500',
});

describe('CommandService.create', () => {
  it('prices the command from the catalogue and gives it a reference', async () => {
    const { service } = setup();

    const command = await service.create(request());
    expect(command.shortReference).toBe('000000001');
    expect(command.totalCents).toBe('1500');
    expect(command.items[0]).toMatchObject({
      name: 'Classic Cheese Burger',
      unitPrice: 750,
    });
  });

  it('refuses a command the article service cannot serve from its stock', async () => {
    const { catalog, commands, service } = setup();
    catalog.shortages = [
      { articleId: BURGER_ID, availableStock: 1, requestedQuantity: 2 },
    ];

    await expect(service.create(request())).rejects.toThrow(
      new OutOfStockError('Article out of stock: Classic Cheese Burger.'),
    );
    expect(catalog.validateCommand).toHaveBeenCalledWith(
      request().items,
      '1500',
    );
    expect(commands.commands).toHaveLength(0);
  });

  it('holds the stock under the idempotency key before saving the command', async () => {
    const { catalog, commands, service } = setup();

    await service.create(request());
    expect(catalog.reserveStock).toHaveBeenCalledWith('key-1', [
      { articleId: BURGER_ID, quantity: 2 },
    ]);

    catalog.reserveStock.mockRejectedValueOnce(
      new OutOfStockError('Article out of stock'),
    );
    await expect(service.create(request('key-2'))).rejects.toThrow(
      OutOfStockError,
    );
    expect(commands.commands).toHaveLength(1);
  });

  it('gives the stock back when the command cannot be saved', async () => {
    const { catalog, commands, service } = setup();
    vi.spyOn(commands, 'createOnce').mockRejectedValueOnce(
      new Error('db down'),
    );

    await expect(service.create(request())).rejects.toThrow('db down');
    expect(catalog.releaseStock).toHaveBeenCalledWith('key-1');
  });

  it('answers a retry with the same command, without reading the catalogue again', async () => {
    const { catalog, commands, service } = setup();

    const first = await service.create(request());
    const retry = await service.create(request());
    expect(retry.shortReference).toBe(first.shortReference);
    expect(commands.commands).toHaveLength(1);
    expect(catalog.validateCommand).toHaveBeenCalledTimes(1);
    // Holds again under the same key: nothing more while still held
    expect(catalog.reserveStock).toHaveBeenNthCalledWith(2, 'key-1', [
      { articleId: BURGER_ID, quantity: 2 },
    ]);
    await expect(
      service.create({ ...request(), totalCents: '750' }),
    ).rejects.toThrow(IdempotencyConflictError);
  });

  it('rejects a wrong total, an unknown article and a malformed command', async () => {
    const { service } = setup();

    await expect(
      service.create({ ...request(), totalCents: '1' }),
    ).rejects.toThrow(
      'The command total does not match the catalogue: 1500 cents.',
    );
    await expect(
      service.create({
        ...request('key-2'),
        items: [
          {
            articleId: '11111111-1111-4111-8111-999999999999',
            quantity: 1,
            customizations: [],
          },
        ],
      }),
    ).rejects.toThrow(ArticleNotFoundError);
    await expect(
      service.create({ ...request('key-3'), items: [] }),
    ).rejects.toThrow(InvalidCommandError);
  });
});

describe('CommandService.confirmPayment', () => {
  it('confirms the payment, then sends the ticket', async () => {
    const { commands, service, tickets } = setup();
    const command = await service.create(request());

    await service.confirmPayment(command.reference, 1500, PAID_AT);
    expect(tickets.send).toHaveBeenCalledWith(
      expect.objectContaining({ id: command.id }),
    );
    expect(commands.commands[0]).toMatchObject({
      paymentConfirmed: true,
      ticketSent: true,
    });
  });

  it('tells the gateway the command is paid, once every step is done', async () => {
    const { notifier, service } = setup();
    const command = await service.create(request());

    await service.confirmPayment(command.reference, 1500, PAID_AT);
    expect(notifier.commandPaid).toHaveBeenCalledWith(
      expect.objectContaining({ reference: command.reference }),
    );
  });

  it('runs each step once when the confirmation is replayed', async () => {
    const { catalog, notifier, service, tickets } = setup();
    const command = await service.create(request());

    await service.confirmPayment(command.reference, 1500, PAID_AT);
    await service.confirmPayment(command.reference, 1500, PAID_AT);
    expect(catalog.confirmStock).toHaveBeenCalledTimes(1);
    expect(tickets.send).toHaveBeenCalledTimes(1);
    expect(notifier.commandPaid).toHaveBeenCalledTimes(2);
  });

  it('refuses a payment of another amount than the command total', async () => {
    const { commands, service } = setup();
    const command = await service.create(request());

    await expect(
      service.confirmPayment(command.reference, 1, PAID_AT),
    ).rejects.toThrow(CatalogMismatchError);
    expect(commands.commands[0]).toMatchObject({ paymentConfirmed: false });
  });

  it('confirms the stock reservation, and serves a paid command even without one', async () => {
    const { catalog, service, tickets } = setup();
    const command = await service.create(request());
    catalog.confirmStock.mockResolvedValueOnce(false);

    await service.confirmPayment(command.reference, 1500, PAID_AT);
    expect(catalog.confirmStock).toHaveBeenCalledWith('key-1');
    expect(tickets.send).toHaveBeenCalledTimes(1);
  });

  it('keeps the payment confirmed when the ticket fails', async () => {
    const { commands, service, tickets } = setup();
    const command = await service.create(request());
    tickets.send.mockRejectedValueOnce(new Error('ticket down'));

    await expect(
      service.confirmPayment(command.reference, 1500, PAID_AT),
    ).rejects.toThrow('ticket down');
    expect(commands.commands[0]).toMatchObject({
      paymentConfirmed: true,
      ticketSent: false,
    });
  });

  it('rejects unknown commands and malformed references', async () => {
    const { service } = setup();

    await expect(
      service.confirmPayment('2026-01-15-000000042', 1500, PAID_AT),
    ).rejects.toThrow(CommandNotFoundError);
    await expect(service.confirmPayment('42', 1500, PAID_AT)).rejects.toThrow(
      InvalidCommandError,
    );
  });
});

describe('CommandService.ticketAvailable', () => {
  it('forwards the ticket of a known command to the gateway', async () => {
    const { notifier, service } = setup();
    const command = await service.create(request());

    await service.ticketAvailable(command.id, 'http://localhost/ticket.pdf');
    expect(notifier.ticketAvailable).toHaveBeenCalledWith(
      expect.objectContaining({ id: command.id }),
      'http://localhost/ticket.pdf',
    );
    await expect(
      service.ticketAvailable('unknown', 'http://localhost/ticket.pdf'),
    ).rejects.toThrow(CommandNotFoundError);
    await expect(service.ticketAvailable(command.id, '')).rejects.toThrow(
      InvalidCommandError,
    );
  });
});

async function paidCommand() {
  const context = setup();
  const command = await context.service.create(request());
  await context.service.confirmPayment(command.reference, 1500, PAID_AT);

  return { ...context, command };
}

describe('CommandService status times', () => {
  it('stores when the command was paid and its ticket sent', async () => {
    const { commands } = await paidCommand();

    expect(commands.commands[0].stats.paidAt).toEqual(new Date(PAID_AT));
    expect(commands.commands[0].stats.ticketSentAt).toBeInstanceOf(Date);
  });

  it('refuses a payment without a valid time', async () => {
    const { service } = setup();
    const command = await service.create(request());

    await expect(
      service.confirmPayment(command.reference, 1500, 'yesterday'),
    ).rejects.toThrow(InvalidCommandError);
  });
});

describe('CommandService.updateKitchenStatus', () => {
  it('moves a paid command to ready, then collected, storing each time', async () => {
    const { command, commands, service } = await paidCommand();

    const ready = await service.updateKitchenStatus(command.reference, 'READY');
    expect(ready.stats.readyAt).toBeInstanceOf(Date);
    const collected = await service.updateKitchenStatus(
      command.reference,
      'COLLECTED',
    );
    expect(collected.stats.collectedAt).toBeInstanceOf(Date);
    expect(commands.commands[0].stats).toMatchObject({
      collectedAt: collected.stats.collectedAt,
      readyAt: ready.stats.readyAt,
    });
  });

  it('accepts the same move twice without changing its time', async () => {
    const { command, service } = await paidCommand();

    const first = await service.updateKitchenStatus(command.reference, 'READY');
    const again = await service.updateKitchenStatus(command.reference, 'READY');
    expect(again.stats.readyAt).toEqual(first.stats.readyAt);
  });

  it('refuses skipped, backward and unpaid moves', async () => {
    const { command, service } = await paidCommand();

    await expect(
      service.updateKitchenStatus(command.reference, 'COLLECTED'),
    ).rejects.toThrow(CommandStatusError);
    await service.updateKitchenStatus(command.reference, 'READY');
    await service.updateKitchenStatus(command.reference, 'COLLECTED');
    await expect(
      service.updateKitchenStatus(command.reference, 'READY'),
    ).rejects.toThrow(CommandStatusError);

    const unpaid = await service.create(request('key-2'));
    await expect(
      service.updateKitchenStatus(unpaid.reference, 'READY'),
    ).rejects.toThrow(CommandStatusError);
    await expect(
      service.updateKitchenStatus(command.reference, 'PREPARING'),
    ).rejects.toThrow(InvalidCommandError);
  });
});

describe('CommandService.listTodayCommands', () => {
  it('lists the commands paid since midnight UTC', async () => {
    const { command, service } = await paidCommand();

    await expect(
      service.listTodayCommands(new Date('2026-01-15T23:00:00.000Z')),
    ).resolves.toEqual([expect.objectContaining({ id: command.id })]);
    await expect(
      service.listTodayCommands(new Date('2026-01-16T08:00:00.000Z')),
    ).resolves.toEqual([]);
  });
});

describe('CommandService.paymentFailed', () => {
  it('gives back the stock of an unpaid command', async () => {
    const { catalog, service } = setup();
    const command = await service.create(request());

    await service.paymentFailed(command.reference);

    expect(catalog.releaseStock).toHaveBeenCalledWith('key-1');
  });

  it('keeps the stock of a paid command, and a retry holds nothing', async () => {
    const { catalog, command, service } = await paidCommand();

    await service.paymentFailed(command.reference);
    await service.create(request());

    expect(catalog.releaseStock).not.toHaveBeenCalled();
    expect(catalog.reserveStock).toHaveBeenCalledTimes(1);
  });

  it('refuses an unknown or invalid reference', async () => {
    const { service } = setup();

    await expect(service.paymentFailed('2026-01-15-000000042')).rejects.toThrow(
      CommandNotFoundError,
    );
    await expect(service.paymentFailed('42')).rejects.toThrow(
      InvalidCommandError,
    );
  });
});
