import { Module } from '@nestjs/common';
import { ProfitLossService } from './profit-loss.service';
import { ProfitLossController } from './profit-loss.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [ProfitLossController],
  providers: [ProfitLossService, PrismaService],
  exports: [ProfitLossService],
})
export class ProfitLossModule {}