// Added by Mohamed Hesham: ITN-14
import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { CreateBudgetEntryDto, UpdateBudgetEntryDto } from './budget-entry.dto.js';
import { BudgetsService } from './budgets.service.js';

@ApiTags('Itinerary Budgets')
@Controller()
@Auth(Role.User) // ownership is checked in ItineraryAccess
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  @Post('itineraries/:id/days/:dayId/budgets')
  @ApiOperation({ summary: 'ITN-14 Add a budget entry to a day' })
  add(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: CreateBudgetEntryDto,
  ) {
    return this.budgets.add(user, id, dayId, dto);
  }

  @Patch('budgets/:id')
  @ApiOperation({ summary: 'ITN-14 Edit a budget entry' })
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateBudgetEntryDto) {
    return this.budgets.update(user, id, dto);
  }

  @Delete('budgets/:id')
  @ApiOperation({ summary: 'ITN-14 Delete a budget entry' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.budgets.remove(user, id);
  }
}
