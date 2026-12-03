// Added by Mohamed Hesham: FLT-29 - moderators need their flight ids to open bookings.
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, ProviderScope } from '../auth/decorators.js';
import { ProviderType, Role } from '../common/enums/index.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { FlightsService } from './flights.service.js';

@ApiTags('Flights')
@Controller('airlines/:id/flights')
export class AirlineFlightsController {
  constructor(private readonly flightsService: FlightsService) {}

  @Get()
  @ProviderScope(ProviderType.Airline)
  @Auth(Role.AirlineModerator)
  @ApiOperation({
    summary:
      "All flights of the moderator's own airline, any status, by departure time",
  })
  list(@Param('id') id: string, @Query() query: PaginationQueryDto) {
    return this.flightsService.listForAirline(id, query);
  }
}
