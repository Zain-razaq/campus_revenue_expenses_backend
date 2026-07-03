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
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpensesService } from './expenses.service';

class ExpenseListQueryDto {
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

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get('categories')
  listCategories() {
    return this.expenses.listCategories();
  }

  @Get('export')
  async exportExpenses(@Query() query: ExpenseListQueryDto) {
    const data = await this.expenses.listExpensesForExport({
      from: query.from,
      to: query.to,
      categoryId: query.categoryId,
    });
    return data;
  }

  @Get()
  list(@Query() query: ExpenseListQueryDto) {
    return this.expenses.listExpenses({
      from: query.from,
      to: query.to,
      categoryId: query.categoryId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Post()
  create(
    @Body() dto: CreateExpenseDto,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.expenses.createExpense(dto, user, ip);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.expenses.updateExpense(id, dto, user, ip);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.expenses.deleteExpense(id, user, ip);
  }
}
