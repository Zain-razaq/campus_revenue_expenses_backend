import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Expense } from '../expenses/entities/expense.entity';
import { Revenue } from '../revenues/entities/revenue.entity';

type MonthlyTrendRow = {
  month: string;
  total: string;
};

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Revenue)
    private readonly revenueRepo: Repository<Revenue>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
  ) {}

  async summary() {
    const rev = await this.revenueRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.amount::numeric),0)', 'total')
      .getRawOne<{ total: string }>();
    const exp = await this.expenseRepo
      .createQueryBuilder('e')
      .select('COALESCE(SUM(e.amount::numeric),0)', 'total')
      .getRawOne<{ total: string }>();
    const totalRevenue = Number(rev?.total ?? 0);
    const totalExpenses = Number(exp?.total ?? 0);
    return {
      totalRevenue,
      totalExpenses,
      net: totalRevenue - totalExpenses,
    };
  }

  async categoryBreakdown(type: 'revenue' | 'expense') {
    const repo = type === 'revenue' ? this.revenueRepo : this.expenseRepo;
    const rows = await repo
      .createQueryBuilder('r')
      .innerJoin('r.category', 'c')
      .select('c.id', 'id')
      .addSelect('c.name', 'name')
      .addSelect('COALESCE(SUM(r.amount::numeric),0)', 'total')
      .groupBy('c.id')
      .addGroupBy('c.name')
      .orderBy('total', 'DESC')
      .getRawMany<{ id: string; name: string; total: string }>();
    return rows.map((r) => ({
      category: { id: Number(r.id), name: r.name },
      total: Number(r.total),
    }));
  }

  async monthlyTrends() {
    const rev = await this.revenueRepo.query<MonthlyTrendRow[]>(
      `
      SELECT TO_CHAR(r.transaction_date, 'YYYY-MM') AS month,
             SUM(r.amount::numeric) AS total
      FROM revenues r
      GROUP BY 1
      ORDER BY 1
    `,
    );
    const exp = await this.expenseRepo.query<MonthlyTrendRow[]>(
      `
      SELECT TO_CHAR(e.transaction_date, 'YYYY-MM') AS month,
             SUM(e.amount::numeric) AS total
      FROM expenses e
      GROUP BY 1
      ORDER BY 1
    `,
    );
    return {
      revenueByMonth: rev.map((r) => ({
        month: r.month,
        total: Number(r.total),
      })),
      expensesByMonth: exp.map((r) => ({
        month: r.month,
        total: Number(r.total),
      })),
    };
  }
}
