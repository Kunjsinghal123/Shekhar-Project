import { PartialType } from '@nestjs/swagger';
import { CreateCustomerOrderDto } from './create-customer-order.dto';
import { IsOptional, IsIn } from 'class-validator';
import { CustomerOrderStatus } from '@prisma/client';

export class UpdateCustomerOrderDto extends PartialType(CreateCustomerOrderDto) {
  @IsOptional()
  @IsIn(['pending', 'purchased', 'fulfilled', 'cancelled'])
  status?: CustomerOrderStatus;
}

export class UpdateCustomerOrderStatusDto {
  @IsIn(['pending', 'purchased', 'fulfilled', 'cancelled'])
  status: CustomerOrderStatus;
}
