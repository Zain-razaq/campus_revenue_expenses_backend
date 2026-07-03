import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { RevenueCategory } from './entities/revenue-category.entity';
import { Revenue } from './entities/revenue.entity';
import { RevenuesController } from './revenues.controller';
import { RevenuesService } from './revenues.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Revenue, RevenueCategory]),
    AuditLogsModule,
  ],
  controllers: [RevenuesController],
  providers: [RevenuesService],
})
export class RevenuesModule {}
