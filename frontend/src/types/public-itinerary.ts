// Public itinerary types: Habiba Karim (IT3)
// Written from the backend source (backend/src/itineraries/public and domain/presenter.ts).
import type { Activity, BudgetEntry, CityGroup, ItineraryDay, TransportCost } from '@/types/itinerary';

export interface PublicOwner {
  id: string;
  name: string;
}

// ITN-21: a copy remembers where it came from.
export interface ClonedFrom {
  itineraryId: string;
  ownerId: string;
  ownerName: string;
  title: string;
  clonedAt: string;
}

// One row of GET /itineraries/public/search.
export interface PublicItinerarySummary {
  _id: string;
  ownerId: string;
  // Missing when the author no longer exists.
  owner?: PublicOwner;
  title: string;
  description?: string;
  countryIds: string[];
  startDate: string;
  endDate: string | null;
  publishedAt?: string;
  dayCount: number;
  days: ItineraryDay[];
  cityGroups: CityGroup[];
  clonedFrom?: ClonedFrom;
}

// GET /itineraries/public/:id also carries what hangs off the itinerary.
export interface PublicItinerary extends PublicItinerarySummary {
  activities?: Activity[];
  budgetEntries?: BudgetEntry[];
  transportCosts?: TransportCost[];
  createdAt: string;
  updatedAt: string;
}
