import { IsNotEmpty, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class OtpVerifyDto {
  @ApiProperty({ example: 'john@example.com or +1234567890' })
  @IsNotEmpty()
  @IsString()
  identifier: string;

  @ApiProperty({ example: '123456', minLength: 4, maxLength: 6 })
  @IsNotEmpty()
  @IsString()
  @Length(4, 6)
  otp: string;
}
