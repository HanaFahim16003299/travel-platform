// Added by Mohamed Hesham: ITN-10
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { IsCurrencyCode } from '../currency/supported-currency.js';

export class CreateActivityDto {
  @ApiProperty({ example: 'Pergamon Museum' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 'Morning visit' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  @ApiPropertyOptional({ example: '09:30', description: 'HH:mm' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'time must be HH:mm' })
  time?: string;

  @ApiPropertyOptional({ example: 14, description: 'Non-negative' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({ example: 'EUR', description: 'Required when there is a cost' })
  @IsOptional()
  @IsCurrencyCode()
  currency?: string;
}

/** Only sent fields change. `time: null` / `cost: null` clear them; name and description cannot be null. */
export class UpdateActivityDto extends PartialType(CreateActivityDto, { skipNullProperties: false }) {}
