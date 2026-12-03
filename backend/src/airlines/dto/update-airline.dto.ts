import { PartialType } from '@nestjs/swagger';
import { CreateAirlineDto } from './create-airline.dto.js';

// Changed by Mohamed Hesham: ACC-15 - isActive removed; only an admin may
// deactivate/reactivate a provider (via the admin providers endpoint).
export class UpdateAirlineDto extends PartialType(CreateAirlineDto) {}
