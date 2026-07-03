import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditLog } from './entities/audit-log.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { Revenue } from '../revenues/entities/revenue.entity';
import { ExpenseCategory } from '../expenses/entities/expense-category.entity';
import { RevenueCategory } from '../revenues/entities/revenue-category.entity';

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,

    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,

    @InjectRepository(Revenue)
    private readonly revenueRepo: Repository<Revenue>,

    @InjectRepository(ExpenseCategory)
    private readonly expenseCategoryRepo: Repository<ExpenseCategory>,

    @InjectRepository(RevenueCategory)
    private readonly revenueCategoryRepo: Repository<RevenueCategory>,
  ) {}

  async log(entry: {
    userId?: number | null;
    action: string;
    resource: 'EXPENSE' | 'REVENUE' | string;
    resourceId?: number | null;
    details?: Record<string, unknown> | null;
    ipAddress?: string | null;
  }): Promise<void> {
    const row = this.repo.create({
      userId: entry.userId ?? null,
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId ?? null,
      details: entry.details ?? null,
      ipAddress: entry.ipAddress ?? null,
    });

    await this.repo.save(row);
  }

  async listForAdmin(params: {
    page: number;
    limit: number;
    resource?: string;
    userId?: number;
  }): Promise<any> {
    const [logs, total] = await this.repo.findAndCount({
      where: {
        ...(params.userId != null ? { userId: params.userId } : {}),
        ...(params.resource ? { resource: params.resource } : {}),
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    });

    const data = await Promise.all(
      logs.map(async (log) => {
        let categoryId: number | null = null;
        let categoryName: string | null = null;
        let amount: number | null = null;

        const resourceId =
          log.resourceId != null ? Number(log.resourceId) : null;

        if (resourceId && log.resource === 'expense') {
          const expense = await this.expenseRepo
            .createQueryBuilder('expense')
            .leftJoinAndSelect('expense.category', 'category')
            .where('expense.id = :id', { id: resourceId })
            .getOne();

          if (expense) {
            categoryId = Number(expense.categoryId) || null;
            amount = expense.amount ? Number(expense.amount) : null;
            categoryName = expense.category?.name || null;
          }
        }

        if (resourceId && log.resource === 'revenue') {
          const revenue = await this.revenueRepo
            .createQueryBuilder('revenue')
            .leftJoinAndSelect('revenue.category', 'category')
            .where('revenue.id = :id', { id: resourceId })
            .getOne();

          if (revenue) {
            categoryId = Number(revenue.categoryId) || null;
            amount = revenue.amount ? Number(revenue.amount) : null;
            categoryName = revenue.category?.name || null;
          }
        }

        return {
          id: log.id,
          user: log.user
            ? {
                id: log.user.id,
                fullName: log.user.fullName,
              }
            : null,

          action: log.action,
          resource: log.resource,
          resourceId: log.resourceId,

          details: {
            categoryId,
            categoryName,
            amount,
          },

          createdAt: log.createdAt
            ? new Date(log.createdAt).toISOString()
            : null,
        };
      }),
    );

    return {
      data,
      total,
    };
  }
}
