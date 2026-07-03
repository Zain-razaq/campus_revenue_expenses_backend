import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Revenue } from '../revenues/entities/revenue.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Revenue)
    private readonly revenueRepo: Repository<Revenue>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async summary() {
    const [rev, exp] = await Promise.all([
      this.revenueRepo
        .createQueryBuilder('r')
        .select('COALESCE(SUM(r.amount::numeric),0)', 'total')
        .getRawOne<{ total: string }>(),
      this.expenseRepo
        .createQueryBuilder('e')
        .select('COALESCE(SUM(e.amount::numeric),0)', 'total')
        .getRawOne<{ total: string }>(),
    ]);
    const totalRevenue = Number(rev?.total ?? 0);
    const totalExpenses = Number(exp?.total ?? 0);
    return {
      totalRevenue,
      totalExpenses,
      net: totalRevenue - totalExpenses,
    };
  }

  async usersLoggedInPerMonth() {
    const rows = await this.userRepo.query<{ month: string; total: string }[]>(
      `
      SELECT TO_CHAR(u.created_at, 'YYYY-MM') AS month,
             COUNT(*)::bigint AS total
      FROM users u
      GROUP BY 1
      ORDER BY 1
    `,
    );
    return rows.map((r) => ({
      month: r.month,
      total: Number(r.total),
    }));
  }
}
