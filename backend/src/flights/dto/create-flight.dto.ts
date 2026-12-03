import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { CabinClass } from '../schemas/flight.schema.js';
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';

export class CreateFlightCabinDto {
  @ApiProperty({ enum: CabinClass })
  @IsEnum(CabinClass)
  cabinClass: CabinClass;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacity: number;

  // Changed by Mohamed Hesham: FLT-04 - price must be greater than 0.
  @ApiProperty({ minimum: 0, exclusiveMinimum: true })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  price: number;

  // Added by Mohamed Hesham: FLT-04, FLT-08, FLT-17
  @ApiProperty({ minimum: 0, description: 'Free checked bags per passenger' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  freeCheckedBags: number;

  // Added by Mohamed Hesham: FLT-04, FLT-08, FLT-17
  @ApiProperty({
    minimum: 0,
    exclusiveMinimum: true,
    description: 'Maximum weight (kg) of each free or extra bag',
  })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  checkedBagWeightKg: number;

  // Changed by Mohamed Hesham: PAY-04 - one platform currency.
  @ApiPropertyOptional({
    default: PLATFORM_CURRENCY,
    enum: [PLATFORM_CURRENCY],
  })
  @IsOptional()
  @IsIn([PLATFORM_CURRENCY])
  currency?: string;
}

export class CreateFlightDto {
  @ApiProperty({ description: 'Existing airline MongoDB ID' })
  @IsMongoId()
  airlineId: string;

  @ApiProperty()
  @IsString()
  @Length(2, 20)
  flightNumber: string;

  @ApiProperty({ description: 'Airport API MongoDB ID' })
  @IsMongoId()
  departureAirportId: string;

  @ApiProperty({ description: 'Airport API MongoDB ID' })
  @IsMongoId()
  arrivalAirportId: string;

  @ApiProperty({
    format: 'date-time',
    // Changed by Mohamed Hesham: FLT-03
    description:
      'ISO 8601 date-time. Without an offset it is the local time of the airport',
  })
  @IsDateString()
  departureTime: string;

  @ApiProperty({
    format: 'date-time',
    // Changed by Mohamed Hesham: FLT-03
    description:
      'ISO 8601 date-time. Without an offset it is the local time of the airport',
  })
  @IsDateString()
  arrivalTime: string;

  @ApiProperty({ type: [CreateFlightCabinDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateFlightCabinDto)
  cabins: CreateFlightCabinDto[];
}
