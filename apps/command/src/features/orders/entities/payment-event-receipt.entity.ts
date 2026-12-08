import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('payment_event_receipts')
export class PaymentEventReceipt {
  @PrimaryColumn({ length: 200, type: 'varchar' })
  eventId: string;

  @Column({ length: 24, type: 'varchar' })
  eventType: string;

  @Column({ length: 64, type: 'varchar' })
  paymentId: string;

  @Column({ length: 64, type: 'varchar' })
  orderId: string;

  @Column({ type: 'timestamptz' })
  occurredAt: Date;

  @Column({ default: () => 'now()', type: 'timestamptz' })
  processedAt: Date;
}
