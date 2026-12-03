// Added by Mohamed Hesham: ITN-16
import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { CreateTransportCostDto, UpdateTransportCostDto } from './transport-cost.dto.js';
import { TransportCostsService } from './transport-costs.service.js';

@ApiTags('Itinerary Transport Costs')
@Controller()
@Auth(Role.User) // ownership is checked in ItineraryAccess
export class TransportCostsController {
  constructor(private readonly transportCosts: TransportCostsService) {}

  @Post('itineraries/:id/transport-costs')
  @ApiOperation({ summary: 'ITN-16 Add an intercity transport cost to a day' })
  add(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CreateTransportCostDto) {
    return this.transportCosts.add(user, id, dto);
  }

  @Patch('transport-costs/:id')
  @ApiOperation({ summary: 'ITN-16 Edit a transport cost' })
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateTransportCostDto) {
    return this.transportCosts.update(user, id, dto);
  }

  @Delete('transport-costs/:id')
  @ApiOperation({ summary: 'ITN-16 Delete a transport cost' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.transportCosts.remove(user, id);
  }
}
