import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Supports audit trails and explaining “who did what” for reports/analytics views.
 * Financial aggregates still come from revenues + expenses.
 */
export class CreateAuditLogsTable1745940006000 implements MigrationInterface {
  name = 'CreateAuditLogsTable1745940006000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" BIGSERIAL PRIMARY KEY,
        "user_id" BIGINT,
        "action" VARCHAR(64) NOT NULL,
        "resource" VARCHAR(64) NOT NULL,
        "resource_id" BIGINT,
        "details" JSONB,
        "ip_address" VARCHAR(45),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_audit_logs_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_created_at" ON "audit_logs" ("created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_user_id" ON "audit_logs" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_resource" ON "audit_logs" ("resource", "resource_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
  }
}
