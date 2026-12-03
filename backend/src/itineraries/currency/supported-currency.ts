// Added by Mohamed Hesham: ITN-14, ITN-18 - only currencies of the seeded dataset (GEN-12) are accepted.
import { applyDecorators, BadRequestException } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import type { ReferenceDataService } from '../../reference-data/reference-data.service.js';

/** DTO field: a three-letter code, upper-cased. */
export const IsCurrencyCode = () =>
  applyDecorators(
    Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase() : value)),
    IsString(),
    Length(3, 3),
  ) as PropertyDecorator;

export async function assertSupportedCurrency(reference: ReferenceDataService, code: string): Promise<void> {
  if (!(await reference.isSupportedCurrency(code))) throw new BadRequestException('Unsupported currency');
}
