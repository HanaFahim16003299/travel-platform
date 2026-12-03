// Added by Mohamed Hesham: ITN-14, ITN-09
import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { BudgetSummaryService } from './budget-summary.service.js';

@ApiTags('Itinerary Budgets')
@Controller('itineraries/:id/budget-summary')
@Auth(Role.User) // ownership is checked in the store (loadOwned)
export class BudgetSummaryController {
  constructor(private readonly budgetSummary: BudgetSummaryService) {}

  @Get()
  @ApiOperation({ summary: 'ITN-14 Budget totals by category, day and city group' })
  summary(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.budgetSummary.summary(user, id);
  }
}
