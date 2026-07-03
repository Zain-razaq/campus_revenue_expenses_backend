import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { User } from './entities/user.entity';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export type SafeUser = {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  imageUrl: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  sanitize(user: User): SafeUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      imageUrl: user.imageUrl ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async findByIdForAuth(id: number): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepo.findOne({
      where: { email: email.toLowerCase() },
      select: [
        'id',
        'email',
        'passwordHash',
        'fullName',
        'role',
        'isActive',
        'createdAt',
        'updatedAt',
      ],
    });
  }

  async register(
    email: string,
    password: string,
    fullName: string,
  ): Promise<SafeUser> {
    const exists = await this.usersRepo.exist({
      where: { email: email.toLowerCase() },
    });
    if (exists) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.usersRepo.create({
      email: email.toLowerCase(),
      passwordHash,
      fullName,
      role: UserRole.USER,
    });
    await this.usersRepo.save(user);
    return this.sanitize(user);
  }

  async validateCredentials(
    email: string,
    password: string,
  ): Promise<SafeUser> {
    const user = await this.findByEmailWithPassword(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.sanitize(user);
  }

  async getMe(id: number): Promise<SafeUser> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.sanitize(user);
  }

  async updateProfile(
    id: number,
    dto: UpdateProfileDto,
    ip?: string | null,
    uploadedImageUrl?: string,
  ): Promise<SafeUser> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const taken = await this.usersRepo.exist({
        where: { email: dto.email.toLowerCase() },
      });
      if (taken) throw new ConflictException('Email already in use');
      user.email = dto.email.toLowerCase();
    }
    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName;
    }
    if (uploadedImageUrl !== undefined) {
      user.imageUrl = uploadedImageUrl;
    } else if (dto.imageUrl !== undefined) {
      user.imageUrl = dto.imageUrl ? String(dto.imageUrl) : null;
    }
    await this.usersRepo.save(user);
    return this.sanitize(user);
  }

  async changePassword(id: number, dto: ChangePasswordDto): Promise<void> {
    const user = await this.usersRepo.findOne({
      where: { id },
      select: ['id', 'email', 'passwordHash', 'fullName', 'role', 'isActive'],
    });
    if (!user) throw new NotFoundException('User not found');
    const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!ok) throw new ForbiddenException('Current password is incorrect');
    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersRepo.save(user);
  }

  async usersList(
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<{ data: SafeUser[]; total: number }> {
    const qb = this.usersRepo
      .createQueryBuilder('u')
      .where('u.role = :role', { role: UserRole.USER })
      .orderBy('u.id', 'ASC');
    if (search?.trim()) {
      qb.andWhere('(u.email ILIKE :s OR u.full_name ILIKE :s)', {
        s: `%${search.trim()}%`,
      });
    }
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
    return { data: rows.map((u) => this.sanitize(u)), total };
  }

  async toggleActive(targetUserId: number): Promise<SafeUser> {
    const user = await this.usersRepo.findOne({ where: { id: targetUserId } });
    if (!user) throw new NotFoundException('User not found');
    user.isActive = !user.isActive;
    await this.usersRepo.save(user);
    return this.sanitize(user);
  }
}
