import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { FlightBookingStatus } from '../../flight-bookings/flight-booking.enums.js';
import { BookingStatus } from '../../hotel-bookings/enums/booking-status.enum.js';
import { BookingType } from '../../payments/enums/payment.enums.js';

// GEN-11: flights and hotels share one set of words (flights add Draft).
const BOOKING_STATUSES = [...new Set<string>([...Object.values(FlightBookingStatus), ...Object.values(BookingStatus)])];

export class ListAdminBookingsQueryDto {
  @ApiPropertyOptional({ enum: BookingType, description: 'Filter by booking type (flight or hotel)' })
  @IsOptional()
  @IsEnum(BookingType)
  type?: BookingType;

  @ApiPropertyOptional({ enum: BOOKING_STATUSES, description: 'Filter by booking status' })
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @ApiPropertyOptional({ description: 'Filter bookings created on or after this ISO date', example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({ description: 'Filter bookings created on or before this ISO date', example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
