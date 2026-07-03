import {
  Body,
  Controller,
  Get,
  Ip,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage, type FileFilterCallback } from 'multer';
import type { Request } from 'express';
import { extname } from 'path';
import { mkdirSync } from 'fs';
import { UserRole } from '../common/enums';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

class UserListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  search?: string;
}

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser('id') id: number) {
    return this.users.getMe(id);
  }

  @Patch('me')
  @UseInterceptors(
    FileInterceptor('imageUrl', {
      storage: diskStorage({
        destination: (_req: Request, _file: Express.Multer.File, cb) => {
          const dest = 'uploads/avatars';
          mkdirSync(dest, { recursive: true });
          cb(null, dest);
        },
        filename: (_req: Request, file: Express.Multer.File, cb) => {
          const safeExt = extname(file.originalname || '').toLowerCase();
          const ext = safeExt && safeExt.length <= 10 ? safeExt : '';
          const name = `avatar-${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`;
          cb(null, name);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (
        _req: Request,
        file: Express.Multer.File,
        cb: FileFilterCallback,
      ) => {
        if (!file.mimetype?.startsWith('image/')) {
          return cb(new BadRequestException('Only image files are allowed'));
        }
        cb(null, true);
      },
    }),
  )
  updateMe(
    @CurrentUser('id') id: number,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
    @Ip() ip: string,
  ) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    const uploadedImageUrl = file
      ? `${baseUrl}/uploads/avatars/${file.filename}`
      : undefined;
    return this.users.updateProfile(id, dto, ip, uploadedImageUrl);
  }

  @Patch('me/password')
  changePassword(
    @CurrentUser('id') id: number,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.users.changePassword(id, dto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  usersList(@Query() query: UserListQueryDto) {
    return this.users.usersList(
      query.page ?? 1,
      query.limit ?? 20,
      query.search,
    );
  }

  @Patch(':id/toggle-active')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  toggleActive(@Param('id', ParseIntPipe) id: number) {
    return this.users.toggleActive(id);
  }
}
