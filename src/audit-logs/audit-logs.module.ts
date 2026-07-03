import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { AuditLogsController } from './audit-logs.controller';
import { AuditLogsService } from './audit-logs.service';
import { Expense } from '../expenses/entities/expense.entity';
import { Revenue } from '../revenues/entities/revenue.entity';
import { ExpenseCategory } from '../expenses/entities/expense-category.entity';
import { RevenueCategory } from '../revenues/entities/revenue-category.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuditLog,
      Expense,
      Revenue,
      ExpenseCategory,
      RevenueCategory,
    ]),
  ],
  controllers: [AuditLogsController],
  providers: [AuditLogsService],
  exports: [AuditLogsService],
})
export class AuditLogsModule {}
