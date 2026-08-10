import { Module } from '@nestjs/common';
import { InvoiceCommunicationsService } from './invoice-communications.service';
import { InvoiceCommunicationsController } from './invoice-communications.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InvoiceCommunicationsController],
  providers: [InvoiceCommunicationsService, PrismaService],
  exports: [InvoiceCommunicationsService],
})
export class InvoiceCommunicationsModule {}