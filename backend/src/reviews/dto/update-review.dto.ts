
import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  ValidateIf,
  IsInt,
  IsString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

export class UpdateReviewDto {
  @ApiPropertyOptional({
    example: 4,
    minimum: 1,
    maximum: 5,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({
    example: 'Very good hotel, but breakfast could improve.',
    maxLength: 1000,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  // Changed by Mohamed Hesham: HTL-23, an empty string removes the review text.
  @MaxLength(1000)
  comment?: string;
}
