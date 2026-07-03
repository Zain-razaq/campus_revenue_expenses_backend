import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { parseEnvString } from './config/parse-env-string';
import { AppController } from './app.controller';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ExpensesModule } from './expenses/expenses.module';
import { ReportsModule } from './reports/reports.module';
import { RevenuesModule } from './revenues/revenues.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: parseEnvString(config.get<string>('DB_HOST'), 'localhost'),
        port: Number(config.get('DB_PORT') ?? 5432),
        username: parseEnvString(config.get<string>('DB_USER'), 'postgres'),
        password: parseEnvString(config.get<string>('DB_PASSWORD')),
        database: parseEnvString(config.get<string>('DB_NAME')),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    AuditLogsModule,
    UsersModule,
    AuthModule,
    RevenuesModule,
    ExpensesModule,
    DashboardModule,
    ReportsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
