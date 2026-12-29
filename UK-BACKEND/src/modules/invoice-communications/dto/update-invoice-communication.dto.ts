import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CommunicationStatus } from './create-invoice-communication.dto';

export class UpdateInvoiceCommunicationDto {
  @ApiPropertyOptional({ enum: CommunicationStatus, example: CommunicationStatus.SENT })
  @IsOptional()
  @IsEnum(CommunicationStatus)
  status?: CommunicationStatus;

  @ApiPropertyOptional({ example: 'Delivered at 10:30 AM' })
  @IsOptional()
  @IsString()
  responseMessage?: string;

  @ApiPropertyOptional({ example: '2026-05-26T10:30:00.000Z' })
  @IsOptional()
  @IsString()
  sentAt?: string;
}