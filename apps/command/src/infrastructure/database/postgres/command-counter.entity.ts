import { Column, Entity, PrimaryColumn } from 'typeorm';

/** The last short reference given each day */
@Entity('command_counters')
export class CommandCounterEntity {
  @PrimaryColumn({ type: 'date' })
  day!: string;

  @Column({ type: 'integer' })
  value!: number;
}
