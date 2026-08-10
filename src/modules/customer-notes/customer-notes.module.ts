import { Module } from '@nestjs/common';
import { CustomerNotesService } from './customer-notes.service';
import { CustomerNotesController } from './customer-notes.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [CustomerNotesController],
  providers: [CustomerNotesService, PrismaService],
  exports: [CustomerNotesService],
})
export class CustomerNotesModule {}