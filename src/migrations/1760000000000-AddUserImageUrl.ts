import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserImageUrl1760000000000 implements MigrationInterface {
  name = 'AddUserImageUrl1760000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "image_url" VARCHAR(2048)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN IF EXISTS "image_url"
    `);
  }
}
