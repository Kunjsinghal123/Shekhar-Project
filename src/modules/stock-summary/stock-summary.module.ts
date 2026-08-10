import { Module } from '@nestjs/common';
import { StockSummaryService } from './stock-summary.service';
import { StockSummaryController } from './stock-summary.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [StockSummaryController],
  providers: [StockSummaryService, PrismaService],
  exports: [StockSummaryService],
})
export class StockSummaryModule {}