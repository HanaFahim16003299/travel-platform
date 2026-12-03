// Added by Mohamed Hesham: ITN-14
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsNumber, Min } from 'class-validator';
import { BudgetCategory } from '../itinerary.constants.js';
import { IsCurrencyCode } from '../currency/supported-currency.js';

export class CreateBudgetEntryDto {
  @ApiProperty({ enum: BudgetCategory })
  @IsEnum(BudgetCategory)
  category: BudgetCategory;

  @ApiProperty({ example: 45.5, description: 'Non-negative' })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: 'EUR' })
  @IsCurrencyCode()
  currency: string;
}

/** Only sent fields change; none of them can be null. */
export class UpdateBudgetEntryDto extends PartialType(CreateBudgetEntryDto, { skipNullProperties: false }) {}
