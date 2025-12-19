import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class OtpRequestDto {
  @ApiProperty({ example: 'john@example.com or +1234567890' })
  @IsNotEmpty()
  @IsString()
  identifier: string;
}
