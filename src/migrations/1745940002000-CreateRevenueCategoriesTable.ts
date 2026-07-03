import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRevenueCategoriesTable1745940002000 implements MigrationInterface {
  name = 'CreateRevenueCategoriesTable1745940002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "revenue_categories" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(128) NOT NULL,
        "description" TEXT,
        "is_active" BOOLEAN NOT NULL DEFAULT true,
        "sort_order" INTEGER NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_revenue_categories_name" UNIQUE ("name")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_revenue_categories_is_active" ON "revenue_categories" ("is_active")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "revenue_categories"`);
  }
}
