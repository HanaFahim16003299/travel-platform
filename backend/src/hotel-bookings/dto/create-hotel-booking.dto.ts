import { ApiProperty } from '@nestjs/swagger';

import {
  IsMongoId,
  IsArray,
  ArrayNotEmpty,
  ValidateNested,
  IsDateString,
  Matches,
  IsInt,
  Min,
  Max,
} from 'class-validator';
// Changed by Mohamed Hesham: HTL-16.
import { Type } from 'class-transformer';

// Added by Mohamed Hesham: HTL-16, the guests assigned to one room.
export class RoomSelectionDto {
  @ApiProperty()
  @IsMongoId()
  roomId: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(0)
  adults: number;

  @ApiProperty({
    type: [Number],
    example: [5, 9],
    description: 'Ages (0-17) of the children in this room, [] if none',
  })
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(17, { each: true })
  childrenAges: number[];
}

export class CreateHotelBookingDto {
  @ApiProperty()
  @IsMongoId()
  hotelId: string;

  // Changed by Mohamed Hesham: HTL-16, rooms with their guests replace roomIds.
  @ApiProperty({ type: [RoomSelectionDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => RoomSelectionDto)
  rooms: RoomSelectionDto[];

  @ApiProperty({ example: '2026-12-10' })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkIn: string;

  @ApiProperty({ example: '2026-12-15' })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkOut: string;
}
