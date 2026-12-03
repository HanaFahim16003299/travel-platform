
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsInt,
  IsString,
  Min,
  Max,
  ValidateIf,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

export class CreateReviewDto {
  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  // Changed by Mohamed Hesham: HTL-23, the review text is optional.
  @ApiPropertyOptional({
    example: 'Excellent hotel and very comfortable rooms.',
    maxLength: 1000,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  comment?: string;
}
