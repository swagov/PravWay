import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: '+79001234567',
    description: 'Phone number in international format',
  })
  @IsString()
  @Matches(/^(\+7|8)\d{10}$/, {
    message: 'Неверный формат номера телефона. Используйте формат +7XXXXXXXXXX или 8XXXXXXXXXX',
  })
  phone: string;
}
