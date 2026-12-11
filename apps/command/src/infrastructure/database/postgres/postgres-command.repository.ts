import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Command, NewCommand } from '../../../domain/command.js';

import { CommandNotFoundError } from '../../../domain/command.errors.js';
import { CommandRepository } from '../../../domain/ports/command.repository.js';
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

    return entity ? toCommand(entity) : undefined;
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

    return toCommand(entity);
  }

  async findById(id: string): Promise<Command> {
    const entity = await this.dataSource
      .getRepository(CommandEntity)
      .findOneBy({ id });
    if (!entity) throw new CommandNotFoundError(id);

    return toCommand(entity);
  }

  async markPaymentConfirmed(id: string): Promise<void> {
    await this.dataSource
      .getRepository(CommandEntity)
      .update(id, { paymentConfirmed: true });
  }

  async markTicketSent(id: string): Promise<void> {
    await this.dataSource
      .getRepository(CommandEntity)
      .update(id, { ticketSent: true });
  }
}

// The only place that knows the database format
function toCommand(entity: CommandEntity): Command {
  return {
    createdAt: entity.createdAt,
    id: entity.id,
    idempotencyKey: entity.idempotencyKey,
    items: entity.items,
    paymentConfirmed: entity.paymentConfirmed,
    reference: entity.reference,
    requestHash: entity.requestHash,
    shortReference: entity.shortReference,
    ticketSent: entity.ticketSent,
    totalCents: entity.totalCents,
  };
}
