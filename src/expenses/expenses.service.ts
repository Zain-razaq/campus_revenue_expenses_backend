import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseCategory } from './entities/expense-category.entity';
import { Expense } from './entities/expense.entity';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    @InjectRepository(ExpenseCategory)
    private readonly categoryRepo: Repository<ExpenseCategory>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  /** Admin may edit any row; users may edit only their own. */
  private canModify(user: AuthUser, row: Expense): boolean {
    return user.role === UserRole.ADMIN || row.recordedById === user.id;
  }

  private toAmountString(n: number): string {
    return n.toFixed(2);
  }

  private generateReferenceNumber(prefix: string): string {
    const date = new Date();
    const dateStr = date.toISOString().slice(2, 10).replace(/-/g, '');
    const random = Math.floor(Math.random() * 10).toString();
    return `${prefix}${dateStr}${random}`;
  }

  async listCategories(): Promise<ExpenseCategory[]> {
    return this.categoryRepo.find({ order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  async listExpenses(params: {
    from?: string;
    to?: string;
    categoryId?: number;
    page: number;
    limit: number;
  }): Promise<{ data: any[]; total: number }> {
    const qb = this.expenseRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.category', 'c')
      .leftJoinAndSelect('e.recordedBy', 'u')
      .orderBy('e.transactionDate', 'DESC')
      .addOrderBy('e.id', 'DESC');

    if (params.from) {
      qb.andWhere('e.transactionDate >= :from', { from: params.from });
    }

    if (params.to) {
      qb.andWhere('e.transactionDate <= (:to)::date', { to: params.to });
    }

    if (params.categoryId != null) {
      qb.andWhere('e.categoryId = :categoryId', {
        categoryId: params.categoryId,
      });
    }

    const total = await qb.getCount();

    const rows = await qb
      .skip((params.page - 1) * params.limit)
      .take(params.limit)
      .getMany();

    const data = rows.map((r) => ({
      id: r.id,

      category: r.category
        ? {
            id: r.category.id,
            name: r.category.name,
          }
        : null,

      recordedBy: r.recordedBy
        ? {
            id: r.recordedBy.id,
            name: r.recordedBy.fullName,
          }
        : null,

      amount: r.amount,
      vendor: r.vendor,
      description: r.description,
      referenceNumber: r.referenceNumber,
      transactionDate: r.transactionDate,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));

    return { data, total };
  }

  async createExpense(
    dto: CreateExpenseDto,
    user: AuthUser,
    ip?: string | null,
  ): Promise<any> {
    const cat = await this.categoryRepo.findOne({
      where: { id: dto.categoryId, isActive: true },
    });
    if (!cat) throw new NotFoundException('Expense category not found');
    const row = this.expenseRepo.create({
      categoryId: dto.categoryId,
      amount: this.toAmountString(dto.amount),
      description: dto.description ?? null,
      vendor: dto.vendor ?? null,
      referenceNumber: await this.generateReferenceNumber('EXP'),
      transactionDate: dto.transactionDate,
      recordedById: user.id,
    });
    await this.expenseRepo.save(row);
    await this.auditLogs.log({
      userId: user.id,
      action: 'expense.create',
      resource: 'expense',
      resourceId: row.id,
      details: { amount: row.amount, categoryId: row.categoryId },
      ipAddress: ip ?? null,
    });
    return {
      id: row.id,
      category: { id: cat.id, name: cat.name },
      amount: row.amount,
      vendor: row.vendor,
      description: row.description,
      referenceNumber: row.referenceNumber,
      transactionDate: row.transactionDate,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async updateExpense(
    id: number,
    dto: UpdateExpenseDto,
    user: AuthUser,
    ip?: string | null,
  ): Promise<any> {
    const row = await this.expenseRepo.findOne({
      where: { id },
      relations: { category: true },
    });
    if (!row) throw new NotFoundException('Expense not found');
    if (!this.canModify(user, row)) {
      throw new ForbiddenException(
        'You can only edit your own records unless you are an admin',
      );
    }
    if (dto.categoryId != null) {
      const cat = await this.categoryRepo.findOne({
        where: { id: dto.categoryId, isActive: true },
      });
      if (!cat) throw new NotFoundException('Expense category not found');
      row.categoryId = dto.categoryId;
      row.category = cat;
    }
    if (dto.amount != null) row.amount = this.toAmountString(dto.amount);
    if (dto.description !== undefined)
      row.description = dto.description ?? null;
    if (dto.vendor !== undefined) row.vendor = dto.vendor ?? null;
    if (dto.referenceNumber !== undefined)
      row.referenceNumber = dto.referenceNumber ?? null;
    if (dto.transactionDate !== undefined)
      row.transactionDate = dto.transactionDate;
    await this.expenseRepo.save(row);
    await this.auditLogs.log({
      userId: user.id,
      action: 'expense.update',
      resource: 'expense',
      resourceId: id,
      details: { ...(dto as object) } as Record<string, unknown>,
      ipAddress: ip ?? null,
    });
    return {
      id: row.id,
      category: row.category
        ? {
            id: row.category.id,
            name: row.category.name,
          }
        : null,
      amount: row.amount,
      vendor: row.vendor,
      description: row.description,
      referenceNumber: row.referenceNumber,
      transactionDate: row.transactionDate,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async deleteExpense(
    id: number,
    user: AuthUser,
    ip?: string | null,
  ): Promise<void> {
    const row = await this.expenseRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Expense not found');
    if (!this.canModify(user, row)) {
      throw new ForbiddenException(
        'You can only delete your own records unless you are an admin',
      );
    }
    await this.expenseRepo.remove(row);
    await this.auditLogs.log({
      userId: user.id,
      action: 'expense.delete',
      resource: 'expense',
      resourceId: id,
      ipAddress: ip ?? null,
    });
  }

  async listExpensesForExport(params: {
    from?: string;
    to?: string;
    categoryId?: number;
  }): Promise<any[]> {
    const qb = this.expenseRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.category', 'c')
      .leftJoinAndSelect('e.recordedBy', 'u')
      .orderBy('e.transactionDate', 'DESC')
      .addOrderBy('e.id', 'DESC');

    if (params.from) {
      qb.andWhere('e.transactionDate >= :from', { from: params.from });
    }

    if (params.to) {
      qb.andWhere('e.transactionDate <= (:to)::date', { to: params.to });
    }

    if (params.categoryId != null) {
      qb.andWhere('e.categoryId = :categoryId', {
        categoryId: params.categoryId,
      });
    }

    const rows = await qb.getMany();

    return rows.map((r) => ({
      id: r.id,
      category: r.category?.name ?? '—',
      recordedBy: r.recordedBy?.fullName ?? '—',
      referenceNumber: r.referenceNumber ?? '—',
      vendor: r.vendor ?? '—',
      transactionDate: r.transactionDate
        ? new Date(r.transactionDate).toISOString().split('T')[0]
        : '—',
      amount: r.amount ?? '—',
      description: r.description ?? '—',
    }));
  }
}
