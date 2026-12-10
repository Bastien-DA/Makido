import type { MigrationInterface, QueryRunner } from 'typeorm';

// IF NOT EXISTS everywhere: the fixtures of the command database create the
// same schema on the first start of a local database
export class InitialCommands1760000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS command_counters (
        day date PRIMARY KEY,
        value integer NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS commands (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "idempotencyKey" varchar NOT NULL UNIQUE,
        "requestHash" varchar NOT NULL,
        reference varchar NOT NULL,
        "shortReference" varchar NOT NULL,
        "createdAt" timestamptz(3) NOT NULL,
        "totalCents" bigint NOT NULL,
        items jsonb NOT NULL,
        "paymentConfirmed" boolean NOT NULL DEFAULT false,
        "ticketSent" boolean NOT NULL DEFAULT false,
        UNIQUE (reference)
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
