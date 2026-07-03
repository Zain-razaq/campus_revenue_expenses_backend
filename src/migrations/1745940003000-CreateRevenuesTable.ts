import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRevenuesTable1745940003000 implements MigrationInterface {
  name = 'CreateRevenuesTable1745940003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "revenues" (
        "id" BIGSERIAL PRIMARY KEY,
        "category_id" BIGINT NOT NULL,
        "amount" NUMERIC(15, 2) NOT NULL,
        "description" TEXT,
        "reference_number" VARCHAR(128),
        "transaction_date" DATE NOT NULL,
        "recorded_by" BIGINT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_revenues_category" FOREIGN KEY ("category_id")
          REFERENCES "revenue_categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_revenues_recorded_by" FOREIGN KEY ("recorded_by")
          REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CHK_revenues_amount_positive" CHECK ("amount" >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_revenues_transaction_date" ON "revenues" ("transaction_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_revenues_category_id" ON "revenues" ("category_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_revenues_recorded_by" ON "revenues" ("recorded_by")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "revenues"`);
  }
}
