import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PaymentEventReceipts1765000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE orders
      ADD COLUMN status varchar(32) NOT NULL DEFAULT 'PENDING_PAYMENT'
    `);
    await queryRunner.query(`
      UPDATE orders
      SET status = CASE
        WHEN "ticketSent" THEN 'COMPLETED'
        WHEN "paymentConfirmed" THEN 'TICKET_PENDING'
        ELSE 'PENDING_PAYMENT'
      END
    `);
    await queryRunner.query(`
      ALTER TABLE orders
      DROP COLUMN "paymentConfirmed",
      DROP COLUMN "ticketSent"
    `);
    await queryRunner.query(`
      CREATE TABLE payment_event_receipts (
        "eventId" varchar(200) PRIMARY KEY,
        "eventType" varchar(24) NOT NULL,
        "paymentId" varchar(64) NOT NULL,
        "orderId" varchar(64) NOT NULL,
        "occurredAt" timestamptz NOT NULL,
        "processedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'Migration irréversible : sauvegarder les données et effectuer un retour arrière manuel.',
      ),
    );
  }
}
