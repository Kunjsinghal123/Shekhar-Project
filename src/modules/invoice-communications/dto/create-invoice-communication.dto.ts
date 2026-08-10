import {
  IsEnum, IsInt, IsOptional, IsString, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum CommunicationChannel {
  WHATSAPP = 'WHATSAPP',
  EMAIL    = 'EMAIL',
  SMS      = 'SMS',
}

export enum CommunicationStatus {
  SENT    = 'SENT',
  FAILED  = 'FAILED',
  PENDING = 'PENDING',
}

export class CreateInvoiceCommunicationDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  invoiceId!: number;

  @ApiProperty({ enum: CommunicationChannel, example: CommunicationChannel.EMAIL })
  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @ApiPropertyOptional({ example: 'customer@example.com' })
  @IsOptional()
  @IsString()
  recipient?: string;

  @ApiPropertyOptional({ enum: CommunicationStatus, example: CommunicationStatus.PENDING })
  @IsOptional()
  @IsEnum(CommunicationStatus)
  status?: CommunicationStatus;

  @ApiPropertyOptional({ example: 'Message delivered successfully' })
  @IsOptional()
  @IsString()
  responseMessage?: string;
}