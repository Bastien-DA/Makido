import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import type { CommandLine } from '../../../domain/command.js';

@Entity('commands')
// The day is in the reference: it is unique on its own
@Index(['reference'], { unique: true })
export class CommandEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  idempotencyKey!: string;

  @Column({ type: 'varchar' })
  requestHash!: string;

  @Column({ type: 'varchar' })
  reference!: string;

  @Column({ type: 'varchar' })
  shortReference!: string;

  @Column({ precision: 3, type: 'timestamptz' })
  createdAt!: Date;

  @Column({ type: 'bigint' })
  totalCents!: string;

  @Column({ type: 'jsonb' })
  items!: CommandLine[];

  @Column({ default: false, type: 'boolean' })
  paymentConfirmed!: boolean;

  @Column({ default: false, type: 'boolean' })
  ticketSent!: boolean;
}
