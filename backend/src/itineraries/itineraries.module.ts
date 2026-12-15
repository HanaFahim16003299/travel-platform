import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlightsModule } from '../flights/flights.module.js';
import { Itinerary, ItinerarySchema } from './schemas/itinerary.schema.js';
// Changed by Mohamed Hesham: ITN-10
import { Activity, ActivitySchema } from './schemas/activity.schema.js';
import { ItineraryAccess } from './shared/itinerary-access.service.js';
import { ActivitiesService } from './activities/activities.service.js';
import { ActivitiesController } from './activities/activities.controller.js';
// Changed by Mohamed Hesham: ITN-12
import { ActivityImagesService } from './activities/activity-images.service.js';
import { ActivityImagesController } from './activities/activity-images.controller.js';
// Changed by Mohamed Hesham: ITN-14
import { BudgetEntry, BudgetEntrySchema } from './schemas/budget-entry.schema.js';
import { BudgetsService } from './budgets/budgets.service.js';
import { BudgetsController } from './budgets/budgets.controller.js';
// Changed by Mohamed Hesham: ITN-16
import { TransportCost, TransportCostSchema } from './schemas/transport-cost.schema.js';
import { TransportCostsService } from './budgets/transport-costs.service.js';
import { TransportCostsController } from './budgets/transport-costs.controller.js';
import { BudgetSummaryService } from './budgets/budget-summary.service.js';
import { BudgetSummaryController } from './budgets/budget-summary.controller.js';
// Changed by Mohamed Hesham: ITN-18
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module.js';
// ITN-28
import { ItineraryPdfService } from './pdf/itinerary-pdf.service.js';
import { ItineraryPdfController } from './pdf/itinerary-pdf.controller.js';
import { ItineraryStore } from './shared/itinerary-store.service.js';
import { ItinerariesService } from './core/itineraries.service.js';
import { ItinerariesController } from './core/itineraries.controller.js';
import { ItineraryDaysService } from './days/itinerary-days.service.js';
import { ItineraryDaysController } from './days/itinerary-days.controller.js';
import { PublicItinerariesService } from './public/public-itineraries.service.js';
import { PublicItinerariesController } from './public/public-itineraries.controller.js';
import { ItineraryTravelService } from './travel/itinerary-travel.service.js';
import { ItineraryTravelController } from './travel/itinerary-travel.controller.js';
import { ItineraryModerationService } from './moderation/itinerary-moderation.service.js';

/**
 * Itineraries core (Hana Tarek). One folder per sub-feature:
 *   domain/     pure rules (no DB, no Nest)        shared/  the store (only DB access) + HTTP guards
 *   core/       my itineraries CRUD + visibility   days/    add / edit / delete / reorder days
 *   public/     public search, view, clone         travel/  hotel + flight search reuse
 *   moderation/ hide / delete for admins (used by the blog's report review)
 */
@Module({
  imports: [
    // Changed by Mohamed Hesham: ITN-10 - child models listed in ITINERARY_CHILD_MODELS.
    MongooseModule.forFeature([
      { name: Itinerary.name, schema: ItinerarySchema },
      { name: Activity.name, schema: ActivitySchema },
      { name: BudgetEntry.name, schema: BudgetEntrySchema },
      { name: TransportCost.name, schema: TransportCostSchema },
    ]),
    FlightsModule, // ITN-26 reuses FlightsService.search (exported by Mahmoud)
    ExchangeRatesModule, // Changed by Mohamed Hesham: ITN-18
  ],
  // Public first: its fixed paths ("public/search") are registered before any ":id" path.
  controllers: [
    PublicItinerariesController,
    ItineraryTravelController,
    ItineraryDaysController,
    ItinerariesController,
    ActivitiesController,
    BudgetsController,
    TransportCostsController,
    BudgetSummaryController,
    ActivityImagesController,
    ItineraryPdfController,
  ],
  providers: [
    ItineraryStore,
    ItinerariesService,
    ItineraryDaysService,
    PublicItinerariesService,
    ItineraryTravelService,
    ItineraryModerationService,
    ItineraryAccess,
    ActivitiesService,
    BudgetsService,
    TransportCostsService,
    BudgetSummaryService,
    ActivityImagesService,
    ItineraryPdfService,
  ],
  // For teammates: Hana Fahim (store.loadOwned for activities/budgets),
  // Mohamed Elhamy (moderation for GEN-10, publicItineraries.listByAuthor for BLG-12).
  exports: [MongooseModule, ItineraryStore, PublicItinerariesService, ItineraryModerationService],
})
export class ItinerariesModule {}