import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';

import type {
  Command,
  CommandRequest,
  KitchenStatus,
  NewCommand,
} from './command.js';
import type { CatalogValidation } from './ports/article-catalog.js';

import {
  CatalogMismatchError,
  CommandStatusError,
  IdempotencyConflictError,
  InvalidCommandError,
  OutOfStockError,
} from './command.errors.js';
import { kitchenStatus } from './command.js';
import { ArticleCatalog } from './ports/article-catalog.js';
import { CommandNotifier } from './ports/command-notifier.js';
import { CommandRepository } from './ports/command.repository.js';
import { TicketSender } from './ports/ticket-sender.js';

@Injectable()
export class CommandService {
  private readonly logger = new Logger(CommandService.name);

  constructor(
    private readonly commands: CommandRepository,
    private readonly catalog: ArticleCatalog,
    private readonly tickets: TicketSender,
    private readonly notifier: CommandNotifier,
  ) {}

  async create(request: CommandRequest): Promise<Command> {
    validateCommandRequest(request);
    const requestHash = createHash('sha256')
      .update(JSON.stringify(request))
      .digest('hex');

    const existing = await this.commands.findByIdempotencyKey(
      request.idempotencyKey,
    );
    if (existing) {
      const command = sameRequest(existing, requestHash);
      // Paying again after a failed payment: its stock was given back
      if (!command.paymentConfirmed) {
        await this.catalog.reserveStock(
          command.idempotencyKey,
          stockOf(command.items),
        );
      }

      return command;
    }

    const validation = await this.catalog.validateCommand(
      request.items,
      request.totalCents,
    );
    ensureValid(validation, request.totalCents);

    await this.catalog.reserveStock(
      request.idempotencyKey,
      stockOf(validation.items),
    );

    const command = await this.saveOrRelease({
      idempotencyKey: request.idempotencyKey,
      items: validation.items,
      requestHash,
      totalCents: validation.totalCents,
    });

    return sameRequest(command, requestHash);
  }

  private async saveOrRelease(data: NewCommand): Promise<Command> {
    try {
      return await this.commands.createOnce(data);
    } catch (error) {
      await this.catalog
        .releaseStock(data.idempotencyKey)
        .catch((releaseError: unknown) => {
          this.logger.error(
            `Stock of command ${data.idempotencyKey} still held, it will expire: ${message(releaseError)}`,
          );
        });
      throw error;
    }
  }

  /** Replayed by the payment service until it succeeds: every step runs once */
  async confirmPayment(
    reference: string,
    amount: number,
    paidAtUtc: string,
  ): Promise<void> {
    const paidAt = validateUtcTime(paidAtUtc);
    const command = await this.commands.findByReference(
      validateReference(reference),
    );
    if (String(amount) !== command.totalCents) {
      throw new CatalogMismatchError(
        `Command ${command.reference} costs ${command.totalCents} cents, ${String(amount)} were paid.`,
      );
    }

    if (!command.paymentConfirmed) {
      await this.commands.markPaymentConfirmed(command.id, paidAt);

      const isConfirmed = await this.catalog.confirmStock(
        command.idempotencyKey,
      );
      if (!isConfirmed) {
        this.logger.warn(
          `Command ${command.id} paid without a stock reservation`,
        );
      }
    }

    if (!command.ticketSent) {
      try {
        await this.tickets.send(command);
      } catch (error) {
        // The payment stays confirmed: a new confirmation retries the ticket
        this.logger.error(
          `Command ${command.id} paid but its ticket failed: ${message(error)}`,
        );
        throw error;
      }

      await this.commands.markTicketSent(command.id, new Date());
    }

    await this.notifier.commandPaid(command);
  }

  /** Replayed by the payment service: releasing twice gives back once */
  async paymentFailed(reference: string): Promise<void> {
    const command = await this.commands.findByReference(
      validateReference(reference),
    );
    if (command.paymentConfirmed) {
      this.logger.warn(
        `Failed payment ignored: command ${command.reference} is already paid`,
      );

      return;
    }

    await this.catalog.releaseStock(command.idempotencyKey);
  }

  async ticketAvailable(commandId: string, ticketUrl: string): Promise<void> {
    if (!isNonEmptyString(commandId) || !isNonEmptyString(ticketUrl)) {
      throw new InvalidCommandError('Invalid ticket callback.');
    }
    const command = await this.commands.findById(commandId);

    await this.notifier.ticketAvailable(command, ticketUrl);
  }

  /** Replayed by the gateway when it gets no answer: the same move is accepted twice */
  async updateKitchenStatus(
    reference: string,
    status: KitchenStatus,
  ): Promise<Command> {
    if (status !== 'READY' && status !== 'COLLECTED') {
      throw new InvalidCommandError('Invalid kitchen status.');
    }
    const command = await this.commands.findByReference(
      validateReference(reference),
    );
    if (!command.paymentConfirmed) {
      throw new CommandStatusError(`Command ${command.reference} is not paid.`);
    }

    const current = kitchenStatus(command);
    if (current === status) return command;
    const expected = status === 'READY' ? 'PREPARING' : 'READY';
    if (current !== expected) {
      throw new CommandStatusError(
        `Command ${command.reference} cannot go from ${current} to ${status}.`,
      );
    }

    const at = new Date();
    await this.commands.recordKitchenStatus(command.id, status, at);
    const field = status === 'READY' ? 'readyAt' : 'collectedAt';

    return { ...command, stats: { ...command.stats, [field]: at } };
  }

  /** The commands paid since 00:00 UTC, for the kitchen board */
  listTodayCommands(now = new Date()): Promise<Command[]> {
    const since = new Date(now);
    since.setUTCHours(0, 0, 0, 0);

    return this.commands.findPaidSince(since);
  }
}

function validateUtcTime(value: unknown): Date {
  const date = typeof value === 'string' ? new Date(value) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    throw new InvalidCommandError('Invalid payment time.');
  }

  return date;
}

function stockOf(
  items: { articleId: string; quantity: number }[],
): { articleId: string; quantity: number }[] {
  return items.map(({ articleId, quantity }) => ({ articleId, quantity }));
}

function ensureValid(validation: CatalogValidation, totalCents: string): void {
  if (validation.invalidItems.length > 0) {
    const names = validation.invalidItems.map(({ articleId }) =>
      articleName(validation, articleId),
    );
    throw new OutOfStockError(`Article out of stock: ${names.join(', ')}.`);
  }
  if (validation.totalCents !== totalCents) {
    throw new CatalogMismatchError(
      `The command total does not match the catalogue: ${validation.totalCents} cents.`,
    );
  }
}

function articleName(validation: CatalogValidation, articleId: string): string {
  const line = validation.items.find((item) => item.articleId === articleId);

  return line?.name ?? articleId;
}

function sameRequest(command: Command, requestHash: string): Command {
  if (command.requestHash !== requestHash) {
    throw new IdempotencyConflictError(
      "Clé d'idempotence déjà utilisée pour une autre commande.",
    );
  }

  return command;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Validation. The gRPC request has the types of the contract, but nothing
// checked its values: a field can be empty, negative or of another type

const CENTS = /^(0|[1-9]\d*)$/;
/** The day, then the nine digits of the short reference */
const REFERENCE = /^\d{4}-\d{2}-\d{2}-\d{9}$/;
const MAX_IDEMPOTENCY_KEY_LENGTH = 200;

/** The lines themselves are checked by the article service, their owner */
function validateCommandRequest(request: CommandRequest): void {
  if (!isIdempotencyKey(request.idempotencyKey)) {
    throw new InvalidCommandError('Invalid idempotency key.');
  }
  if (!isCents(request.totalCents)) {
    throw new InvalidCommandError('Invalid command total.');
  }
  if (!Array.isArray(request.items) || request.items.length === 0) {
    throw new InvalidCommandError('The command has no line.');
  }
}

function validateReference(reference: unknown): string {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) {
    throw new InvalidCommandError('Invalid command reference.');
  }

  return reference;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isIdempotencyKey(value: unknown): value is string {
  return isNonEmptyString(value) && value.length <= MAX_IDEMPOTENCY_KEY_LENGTH;
}

function isCents(value: unknown): value is string {
  return typeof value === 'string' && CENTS.test(value);
}
