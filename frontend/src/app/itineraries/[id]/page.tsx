// Itinerary page: Hana Fahim
import type { Metadata } from 'next';
import { ItineraryEditor } from '@/components/itinerary/ItineraryEditor';
import { ApiError } from '@/lib/api';
import { getAllCities, getAllCountries, getCurrencies } from '@/lib/reference';
import { serverApi } from '@/lib/server-api';
import type { BudgetSummary, ItineraryDetail } from '@/types/itinerary';

export const metadata: Metadata = {
  title: 'Itinerary',
  robots: { index: false },
};

// The budget is an extra: when only it fails, the page still opens without the subtotals.
async function getSummary(id: string, returnTo: string): Promise<BudgetSummary | null> {
  try {
    return await serverApi<BudgetSummary>(`/itineraries/${id}/budget-summary`, returnTo);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

// SSR + client: the first view is rendered on the server with the user's own data, and the
// editor then changes it through the API and asks the server for a fresh copy (router.refresh).
export default async function ItineraryPage({ params }: PageProps<'/itineraries/[id]'>) {
  const { id } = await params;
  const returnTo = `/itineraries/${id}`;
  const itinerary = await serverApi<ItineraryDetail>(`/itineraries/${id}`, returnTo);
  const [summary, countries, cities, currencies] = await Promise.all([
    getSummary(id, returnTo),
    getAllCountries(),
    getAllCities(),
    getCurrencies(),
  ]);

  return <ItineraryEditor itinerary={itinerary} summary={summary} countries={countries} cities={cities} currencies={currencies} />;
}
