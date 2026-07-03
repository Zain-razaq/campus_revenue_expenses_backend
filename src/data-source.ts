import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { parseEnvString } from './config/parse-env-string';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: parseEnvString(process.env.DB_HOST, 'localhost'),
  port: Number(process.env.DB_PORT ?? 5432),
  username: parseEnvString(process.env.DB_USER, 'postgres'),
  password: parseEnvString(process.env.DB_PASSWORD),
  database: parseEnvString(process.env.DB_NAME),
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
