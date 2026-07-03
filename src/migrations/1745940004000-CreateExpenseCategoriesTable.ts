import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExpenseCategoriesTable1745940004000 implements MigrationInterface {
  name = 'CreateExpenseCategoriesTable1745940004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "expense_categories" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(128) NOT NULL,
        "description" TEXT,
        "is_active" BOOLEAN NOT NULL DEFAULT true,
        "sort_order" INTEGER NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_expense_categories_name" UNIQUE ("name")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_expense_categories_is_active" ON "expense_categories" ("is_active")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "expense_categories"`);
  }
}
