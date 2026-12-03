import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateAirlineDto } from './create-airline.dto.js';

// Changed by Mohamed Hesham: ACC-15 - isActive removed; only an admin may
// deactivate/reactivate a provider (via the admin providers endpoint).
// Changed by Mohamed Hesham: GEN-08 - the logo is set only through the upload endpoint.
export class UpdateAirlineDto extends PartialType(
  OmitType(CreateAirlineDto, ['logo'] as const),
) {}
