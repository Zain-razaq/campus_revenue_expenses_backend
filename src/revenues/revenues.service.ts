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
import { CreateRevenueDto } from './dto/create-revenue.dto';
import { UpdateRevenueDto } from './dto/update-revenue.dto';
import { RevenueCategory } from './entities/revenue-category.entity';
import { Revenue } from './entities/revenue.entity';

@Injectable()
export class RevenuesService {
  constructor(
    @InjectRepository(Revenue)
    private readonly revenueRepo: Repository<Revenue>,
    @InjectRepository(RevenueCategory)
    private readonly categoryRepo: Repository<RevenueCategory>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private canModify(user: AuthUser, revenue: Revenue): boolean {
    return user.role === UserRole.ADMIN || revenue.recordedById === user.id;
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

  async listCategories(): Promise<RevenueCategory[]> {
    return this.categoryRepo.find({ order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  async listRevenues(params: {
    from?: string;
    to?: string;
    categoryId?: number;
    page: number;
    limit: number;
  }): Promise<{ data: any[]; total: number }> {
    const qb = this.revenueRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.category', 'c')
      .leftJoinAndSelect('r.recordedBy', 'u')
      .orderBy('r.transactionDate', 'DESC')
      .addOrderBy('r.id', 'DESC');

    if (params.from) {
      qb.andWhere('r.transactionDate >= :from', { from: params.from });
    }

    if (params.to) {
      qb.andWhere('r.transactionDate <= (:to)::date', { to: params.to });
    }

    if (params.categoryId != null) {
      qb.andWhere('r.categoryId = :categoryId', {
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
      description: r.description,
      referenceNumber: r.referenceNumber,
      transactionDate: r.transactionDate,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));

    return { data, total };
  }

  async createRevenue(
    dto: CreateRevenueDto,
    user: AuthUser,
    ip?: string | null,
  ): Promise<any> {
    const cat = await this.categoryRepo.findOne({
      where: { id: Number(dto.categoryId), isActive: true },
    });

    if (!cat) throw new NotFoundException('Revenue category not found');

    const row = this.revenueRepo.create({
      categoryId: Number(dto.categoryId),
      amount: this.toAmountString(dto.amount),
      description: dto.description ?? null,
      referenceNumber: await this.generateReferenceNumber('REV'),
      transactionDate: dto.transactionDate,
      recordedById: user.id,
    });

    await this.revenueRepo.save(row);

    await this.auditLogs.log({
      userId: user.id,
      action: 'revenue.create',
      resource: 'revenue',
      resourceId: row.id,
      details: { amount: row.amount, categoryId: row.categoryId },
      ipAddress: ip ?? null,
    });

    return {
      id: row.id,
      category: { id: cat.id, name: cat.name },
      amount: row.amount,
      description: row.description,
      referenceNumber: row.referenceNumber,
      transactionDate: row.transactionDate,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async updateRevenue(
    id: number,
    dto: UpdateRevenueDto,
    user: AuthUser,
    ip?: string | null,
  ): Promise<any> {
    const row = await this.revenueRepo.findOne({
      where: { id },
      relations: { category: true },
    });

    if (!row) throw new NotFoundException('Revenue not found');

    if (!this.canModify(user, row)) {
      throw new ForbiddenException(
        'You can only edit your own records unless you are an admin',
      );
    }

    if (dto.categoryId != null) {
      const cat = await this.categoryRepo.findOne({
        where: { id: Number(dto.categoryId), isActive: true },
      });
      if (!cat) throw new NotFoundException('Revenue category not found');
      row.categoryId = Number(dto.categoryId);
      row.category = cat;
    }
    if (dto.amount != null) row.amount = this.toAmountString(dto.amount);
    if (dto.description !== undefined)
      row.description = dto.description ?? null;
    if (dto.referenceNumber !== undefined)
      row.referenceNumber = dto.referenceNumber ?? null;
    if (dto.transactionDate !== undefined)
      row.transactionDate = dto.transactionDate;

    await this.revenueRepo.save(row);

    await this.auditLogs.log({
      userId: user.id,
      action: 'revenue.update',
      resource: 'revenue',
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
      description: row.description,
      referenceNumber: row.referenceNumber,
      transactionDate: row.transactionDate,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async deleteRevenue(
    id: number,
    user: AuthUser,
    ip?: string | null,
  ): Promise<void> {
    const row = await this.revenueRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Revenue not found');
    if (!this.canModify(user, row)) {
      throw new ForbiddenException(
        'You can only delete your own records unless you are an admin',
      );
    }
    await this.revenueRepo.remove(row);
    await this.auditLogs.log({
      userId: user.id,
      action: 'revenue.delete',
      resource: 'revenue',
      resourceId: id,
      ipAddress: ip ?? null,
    });
  }

  async listRevenuesForExport(params: {
    from?: string;
    to?: string;
    categoryId?: number;
  }): Promise<any[]> {
    const qb = this.revenueRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.category', 'c')
      .leftJoinAndSelect('r.recordedBy', 'u')
      .orderBy('r.transactionDate', 'DESC')
      .addOrderBy('r.id', 'DESC');

    if (params.from) {
      qb.andWhere('r.transactionDate >= :from', { from: params.from });
    }

    if (params.to) {
      qb.andWhere('r.transactionDate <= (:to)::date', { to: params.to });
    }

    if (params.categoryId != null) {
      qb.andWhere('r.categoryId = :categoryId', {
        categoryId: params.categoryId,
      });
    }

    const rows = await qb.getMany();

    return rows.map((r) => ({
      id: r.id,
      category: r.category?.name ?? '—',
      recordedBy: r.recordedBy?.fullName ?? '—',
      referenceNumber: r.referenceNumber ?? '—',
      transactionDate: r.transactionDate
        ? new Date(r.transactionDate).toISOString().split('T')[0]
        : '—',
      amount: r.amount ?? '—',
      description: r.description ?? '—',
    }));
  }
}
