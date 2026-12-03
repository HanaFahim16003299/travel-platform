// Added by Mohamed Hesham: ITN-16
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsNumber, IsString, MaxLength, Min } from 'class-validator';
import { IsCurrencyCode } from '../currency/supported-currency.js';

export class CreateTransportCostDto {
  @ApiProperty({ example: 'Train' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  mode: string;

  @ApiProperty({ description: 'City id (reference data)' })
  @IsMongoId()
  fromCityId: string;

  @ApiProperty({ description: 'City id (reference data)' })
  @IsMongoId()
  toCityId: string;

  @ApiProperty({ example: 39.9, description: 'Non-negative' })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: 'EUR' })
  @IsCurrencyCode()
  currency: string;

  @ApiProperty({ description: 'Id of a day of this itinerary' })
  @IsMongoId()
  dayId: string;
}

/** Only sent fields change; none of them can be null. */
export class UpdateTransportCostDto extends PartialType(CreateTransportCostDto, { skipNullProperties: false }) {}
