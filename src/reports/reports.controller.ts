import { Controller, Get, Query } from '@nestjs/common';
import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { ReportsService } from './reports.service';

class ReportsRangeDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}

class CategoryBreakdownQueryDto extends ReportsRangeDto {
  @IsIn(['revenue', 'expense'])
  type: 'revenue' | 'expense';
}

class MonthlyTrendsQueryDto {}

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  summary() {
    return this.reports.summary();
  }

  @Get('category-breakdown')
  categoryBreakdown(@Query() query: CategoryBreakdownQueryDto) {
    return this.reports.categoryBreakdown(query.type);
  }

  @Get('monthly-trends')
  monthlyTrends(@Query() query: MonthlyTrendsQueryDto) {
    return this.reports.monthlyTrends();
  }
}
