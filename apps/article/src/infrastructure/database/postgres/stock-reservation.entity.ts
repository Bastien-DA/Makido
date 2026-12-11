import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

import {
  RESERVATION_STATUSES,
  type ReservationStatus,
} from '../../../domain/article.js';

/** The stock taken by a command, until it is paid, given back or expired */
@Entity('stock_reservations')
export class StockReservationEntity {
  /** The idempotency key of the command */
  @PrimaryColumn({ length: 200, name: 'command_key' })
  commandKey!: string;

  /** Article id → quantity, summed over the lines */
  @Column({ type: 'jsonb' })
  items!: Record<string, number>;

  @Column({
    enum: RESERVATION_STATUSES,
    type: 'enum',
    enumName: 'stock_reservations_status_enum',
  })
  status!: ReservationStatus;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
