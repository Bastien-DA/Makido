import { Column, Entity, PrimaryColumn } from 'typeorm';

/** When a command changed status, read by the stats export */
@Entity('command_stats')
export class CommandStatsEntity {
  @PrimaryColumn('uuid')
  commandId!: string;

  @Column({ nullable: true, precision: 3, type: 'timestamptz' })
  paidAt!: Date | null;

  @Column({ nullable: true, precision: 3, type: 'timestamptz' })
  ticketSentAt!: Date | null;

  @Column({ nullable: true, precision: 3, type: 'timestamptz' })
  readyAt!: Date | null;

  @Column({ nullable: true, precision: 3, type: 'timestamptz' })
  collectedAt!: Date | null;
}
