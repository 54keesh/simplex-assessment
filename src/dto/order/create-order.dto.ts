import { IsNotEmpty, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentType } from '../../entities/order.entity';

export class CreateOrderDto {
  @ApiProperty({ enum: PaymentType, example: PaymentType.CASH })
  @IsNotEmpty()
  @IsEnum(PaymentType)
  paymentType: PaymentType;
}
