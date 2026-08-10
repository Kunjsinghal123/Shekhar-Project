import { Module } from '@nestjs/common';
import { DailySalesService } from './daily-sales.service';
import { DailySalesController } from './daily-sales.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [DailySalesController],
  providers: [DailySalesService, PrismaService],
  exports: [DailySalesService],
})
export class DailySalesModule {}