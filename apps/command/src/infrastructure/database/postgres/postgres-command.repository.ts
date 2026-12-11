import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, MoreThanOrEqual } from 'typeorm';

import type {
  Command,
  CommandStats,
  KitchenStatus,
  NewCommand,
} from '../../../domain/command.js';

import { CommandNotFoundError } from '../../../domain/command.errors.js';
import { NO_STATS } from '../../../domain/command.js';
import { CommandRepository } from '../../../domain/ports/command.repository.js';
import { CommandStatsEntity } from './command-stats.entity.js';
import { CommandEntity } from './command.entity.js';

const MAX_SHORT_REFERENCE = 999_999_999;

@Injectable()
export class PostgresCommandRepository extends CommandRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {
    super();
  }

  async findByIdempotencyKey(key: string): Promise<Command | undefined> {
    const entity = await this.dataSource
      .getRepository(CommandEntity)
      .findOneBy({ idempotencyKey: key });

    return entity ? this.withStats(entity) : undefined;
  }

  async createOnce(data: NewCommand): Promise<Command> {
    return this.dataSource.transaction(async (manager) => {
      // Two calls with the same key wait for each other: the second one
      // finds the command of the first instead of a unique key error
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [data.idempotencyKey],
      );
      const commands = manager.getRepository(CommandEntity);
      const existing = await commands.findOneBy({
        idempotencyKey: data.idempotencyKey,
      });
      if (existing) return toCommand(existing);

      const createdAt = new Date();
      const day = createdAt.toISOString().slice(0, 10);
      const counters: { value: number }[] = await manager.query(
        `INSERT INTO command_counters (day, value) VALUES ($1, 1)
         ON CONFLICT (day) DO UPDATE SET value = CASE
           WHEN command_counters.value = ${MAX_SHORT_REFERENCE} THEN 1
           ELSE command_counters.value + 1
         END
         RETURNING value`,
        [day],
      );
      const shortReference = String(counters[0].value).padStart(9, '0');

      return toCommand(
        await commands.save(
          commands.create({
            ...data,
            createdAt,
            reference: `${day}-${shortReference}`,
            shortReference,
          }),
        ),
      );
    });
  }

  async findByReference(reference: string): Promise<Command> {
    const entity = await this.dataSource
      .getRepository(CommandEntity)
      .findOneBy({ reference });
    if (!entity) throw new CommandNotFoundError(reference);

    return this.withStats(entity);
  }

  async findById(id: string): Promise<Command> {
    const entity = await this.dataSource
      .getRepository(CommandEntity)
      .findOneBy({ id });
    if (!entity) throw new CommandNotFoundError(id);

    return this.withStats(entity);
  }

  async findPaidSince(since: Date): Promise<Command[]> {
    const stats = await this.dataSource.getRepository(CommandStatsEntity).find({
      order: { paidAt: 'ASC' },
      where: { paidAt: MoreThanOrEqual(since) },
    });
    if (stats.length === 0) return [];

    const entities = await this.dataSource
      .getRepository(CommandEntity)
      .findBy({ id: In(stats.map(({ commandId }) => commandId)) });
    const byId = new Map(entities.map((entity) => [entity.id, entity]));

    return stats.flatMap((row) => {
      const entity = byId.get(row.commandId);

      return entity ? [toCommand(entity, row)] : [];
    });
  }

  async markPaymentConfirmed(id: string, paidAt: Date): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(CommandEntity)
        .update(id, { paymentConfirmed: true });
      await manager
        .getRepository(CommandStatsEntity)
        .upsert({ commandId: id, paidAt }, ['commandId']);
    });
  }

  async markTicketSent(id: string, at: Date): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(CommandEntity)
        .update(id, { ticketSent: true });
      await manager
        .getRepository(CommandStatsEntity)
        .upsert({ commandId: id, ticketSentAt: at }, ['commandId']);
    });
  }

  async recordKitchenStatus(
    id: string,
    status: Exclude<KitchenStatus, 'PREPARING'>,
    at: Date,
  ): Promise<void> {
    const field = status === 'READY' ? 'readyAt' : 'collectedAt';
    await this.dataSource
      .getRepository(CommandStatsEntity)
      .upsert({ commandId: id, [field]: at }, ['commandId']);
  }

  private async withStats(entity: CommandEntity): Promise<Command> {
    const stats = await this.dataSource
      .getRepository(CommandStatsEntity)
      .findOneBy({ commandId: entity.id });

    return toCommand(entity, stats);
  }
}

// The only place that knows the database format
function toCommand(
  entity: CommandEntity,
  stats?: CommandStatsEntity | null,
): Command {
  return {
    createdAt: entity.createdAt,
    id: entity.id,
    idempotencyKey: entity.idempotencyKey,
    items: entity.items,
    paymentConfirmed: entity.paymentConfirmed,
    reference: entity.reference,
    requestHash: entity.requestHash,
    shortReference: entity.shortReference,
    stats: stats ? toStats(stats) : NO_STATS,
    ticketSent: entity.ticketSent,
    totalCents: entity.totalCents,
  };
}

function toStats(stats: CommandStatsEntity): CommandStats {
  return {
    collectedAt: stats.collectedAt,
    paidAt: stats.paidAt,
    readyAt: stats.readyAt,
    ticketSentAt: stats.ticketSentAt,
  };
}
