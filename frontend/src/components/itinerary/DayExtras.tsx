'use client';
// Everything planned on one day: activities, budget and transport: Hana Fahim
import { ActivitiesSection } from '@/components/itinerary/ActivitiesSection';
import { BudgetSection } from '@/components/itinerary/BudgetSection';
import { TransportSection } from '@/components/itinerary/TransportSection';
import type { City, ItineraryDay, ItineraryDetail } from '@/types/itinerary';

interface DayExtrasProps {
  itinerary: ItineraryDetail;
  day: ItineraryDay;
  cities: City[];
  cityNames: Map<string, string>;
  currencies: string[];
  defaultCurrency: string;
}

export function DayExtras({ itinerary, day, cities, cityNames, currencies, defaultCurrency }: DayExtrasProps) {
  const forDay = <T extends { dayId: string }>(items: T[] | undefined) => (items ?? []).filter((item) => item.dayId === day._id);

  return (
    <>
      <ActivitiesSection
        itineraryId={itinerary._id}
        dayId={day._id}
        activities={forDay(itinerary.activities)}
        currencies={currencies}
        defaultCurrency={defaultCurrency}
      />
      <BudgetSection
        itineraryId={itinerary._id}
        dayId={day._id}
        entries={forDay(itinerary.budgetEntries)}
        currencies={currencies}
        defaultCurrency={defaultCurrency}
      />
      <TransportSection
        itineraryId={itinerary._id}
        dayId={day._id}
        costs={forDay(itinerary.transportCosts)}
        cities={cities}
        cityNames={cityNames}
        dayCityId={day.cityId}
        currencies={currencies}
        defaultCurrency={defaultCurrency}
      />
    </>
  );
}
