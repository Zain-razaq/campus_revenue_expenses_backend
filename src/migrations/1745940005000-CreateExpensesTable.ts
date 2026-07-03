import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExpensesTable1745940005000 implements MigrationInterface {
  name = 'CreateExpensesTable1745940005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "expenses" (
        "id" BIGSERIAL PRIMARY KEY,
        "category_id" BIGINT NOT NULL,
        "amount" NUMERIC(15, 2) NOT NULL,
        "description" TEXT,
        "vendor" VARCHAR(255),
        "reference_number" VARCHAR(128),
        "transaction_date" DATE NOT NULL,
        "recorded_by" BIGINT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_expenses_category" FOREIGN KEY ("category_id")
          REFERENCES "expense_categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_expenses_recorded_by" FOREIGN KEY ("recorded_by")
          REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CHK_expenses_amount_positive" CHECK ("amount" >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_transaction_date" ON "expenses" ("transaction_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_category_id" ON "expenses" ("category_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_recorded_by" ON "expenses" ("recorded_by")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "expenses"`);
  }
}
