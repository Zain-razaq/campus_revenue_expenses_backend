/**
 * One-time (or repeat-safe) admin bootstrap.
 * Set ADMIN_EMAIL, ADMIN_PASSWORD, and optionally ADMIN_FULL_NAME in `.env`, then from `backend/` run:
 *   npm run create-admin
 *
 * If the email already exists as a user, that account is promoted to admin and the password is updated.
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../src/common/enums';
import { AppDataSource } from '../src/data-source';
import { User } from '../src/users/entities/user.entity';

dotenv.config();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'Administrator';

  if (!email || !password) {
    console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD in .env');
    process.exit(1);
  }

  await AppDataSource.initialize();
  const repo = AppDataSource.getRepository(User);

  const existing = await repo.findOne({
    where: { email },
    select: ['id', 'email', 'fullName', 'role', 'passwordHash', 'isActive'],
  });

  const passwordHash = await bcrypt.hash(password, 10);

  if (existing) {
    existing.role = UserRole.ADMIN;
    existing.passwordHash = passwordHash;
    existing.fullName = fullName || existing.fullName;
    existing.isActive = true;
    await repo.save(existing);
    console.log(
      `Updated existing account to admin: ${email} (id=${existing.id})`,
    );
  } else {
    const user = repo.create({
      email,
      fullName,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    });
    await repo.save(user);
    console.log(`Created admin: ${email}`);
  }

  await AppDataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
