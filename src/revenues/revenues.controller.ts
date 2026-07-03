import {
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { CreateRevenueDto } from './dto/create-revenue.dto';
import { UpdateRevenueDto } from './dto/update-revenue.dto';
import { RevenuesService } from './revenues.service';

class RevenueListQueryDto {
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;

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
}

@Controller('revenues')
export class RevenuesController {
  constructor(private readonly revenues: RevenuesService) {}

  @Get('categories')
  listCategories() {
    return this.revenues.listCategories();
  }

  @Get('export')
  async exportRevenues(@Query() query: RevenueListQueryDto) {
    const data = await this.revenues.listRevenuesForExport({
      from: query.from,
      to: query.to,
      categoryId: query.categoryId,
    });
    return data;
  }

  @Get()
  list(@Query() query: RevenueListQueryDto) {
    return this.revenues.listRevenues({
      from: query.from,
      to: query.to,
      categoryId: query.categoryId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Post()
  create(
    @Body() dto: CreateRevenueDto,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.revenues.createRevenue(dto, user, ip);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRevenueDto,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.revenues.updateRevenue(id, dto, user, ip);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.revenues.deleteRevenue(id, user, ip);
  }
}
