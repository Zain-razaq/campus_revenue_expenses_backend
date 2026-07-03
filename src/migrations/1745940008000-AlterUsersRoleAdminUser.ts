import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlterUsersRoleAdminUser1745940008000 implements MigrationInterface {
  name = 'AlterUsersRoleAdminUser1745940008000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "CHK_users_role"`,
    );
    await queryRunner.query(
      `UPDATE "users" SET "role" = 'user' WHERE "role" IN ('staff', 'viewer')`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'user'`,
    );
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'user'))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "CHK_users_role"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff'`,
    );
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'staff', 'viewer'))
    `);
  }
}
