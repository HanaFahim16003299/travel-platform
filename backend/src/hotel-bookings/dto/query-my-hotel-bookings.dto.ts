// Added by Mohamed Hesham: HTL-20, pagination plus the reservation group.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { BOOKING_GROUPS } from '../domain/booking-groups.js';
import type { BookingGroup } from '../domain/booking-groups.js';

export class QueryMyHotelBookingsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Object.keys(BOOKING_GROUPS) })
  @IsOptional()
  @IsIn(Object.keys(BOOKING_GROUPS))
  group?: BookingGroup;
}
