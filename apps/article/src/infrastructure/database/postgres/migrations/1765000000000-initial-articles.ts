import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialArticles1765000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // IF NOT EXISTS everywhere: the fixtures of article-db create the same
    // schema on the first start of a local database
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE articles_category_enum AS ENUM ('BURGER', 'MENU', 'SIDE', 'DRINK', 'DESSERT', 'SAUCE');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS articles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL,
        description text,
        category articles_category_enum NOT NULL DEFAULT 'BURGER',
        price decimal(10,2) NOT NULL CHECK (price >= 0),
        "imageUrl" varchar,
        stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
        allergens text[] NOT NULL DEFAULT '{}',
        ingredients text[] NOT NULL DEFAULT '{}',
        customizations jsonb NOT NULL DEFAULT '[]'::jsonb,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS articles_category_name_idx ON articles (category, name)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE articles');
    await queryRunner.query('DROP TYPE articles_category_enum');
  }
}
