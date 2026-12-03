// Added by Mohamed Hesham: ITN-10
import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { ActivitiesService } from './activities.service.js';
import { CreateActivityDto, UpdateActivityDto } from './activity.dto.js';

@ApiTags('Itinerary Activities')
@Controller()
@Auth(Role.User) // ownership is checked in ItineraryAccess
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}

  @Post('itineraries/:id/days/:dayId/activities')
  @ApiOperation({ summary: 'ITN-10 Add an activity to a day' })
  add(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: CreateActivityDto,
  ) {
    return this.activities.add(user, id, dayId, dto);
  }

  @Patch('activities/:id')
  @ApiOperation({ summary: 'ITN-10 Edit an activity' })
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateActivityDto) {
    return this.activities.update(user, id, dto);
  }

  @Delete('activities/:id')
  @ApiOperation({ summary: 'ITN-10 Delete an activity' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.activities.remove(user, id);
  }
}
