import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CommandStats1770000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS command_stats (
        "commandId" uuid PRIMARY KEY REFERENCES commands(id) ON DELETE CASCADE,
        "paidAt" timestamptz(3),
        "ticketSentAt" timestamptz(3),
        "readyAt" timestamptz(3),
        "collectedAt" timestamptz(3)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS command_stats_paid_at
        ON command_stats ("paidAt")
    `);
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'Irreversible migration: back up the data and roll back manually.',
      ),
    );
  }
}
