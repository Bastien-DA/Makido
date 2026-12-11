import type { MigrationInterface, QueryRunner } from 'typeorm';

export class StockReservations1765100000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE articles
        ADD COLUMN IF NOT EXISTS reserved integer NOT NULL DEFAULT 0 CHECK (reserved >= 0)
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE stock_reservations_status_enum AS ENUM ('RESERVED', 'CONFIRMED', 'RELEASED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS stock_reservations (
        command_key varchar(200) PRIMARY KEY,
        items jsonb NOT NULL,
        status stock_reservations_status_enum NOT NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    // The expiry job only looks at the reservations still held
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS stock_reservations_reserved_expires_idx
        ON stock_reservations (expires_at) WHERE status = 'RESERVED'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE stock_reservations');
    await queryRunner.query('DROP TYPE stock_reservations_status_enum');
    await queryRunner.query('ALTER TABLE articles DROP COLUMN reserved');
  }
}
