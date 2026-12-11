// Reference data for selects: Hana Fahim
import { api, type Paginated } from '@/lib/api';
import type { City, Country } from '@/types/itinerary';

const MAX_LIMIT = 100;

// Reference data is the same for everyone and only changes when the backend restarts,
// so it is cached for an hour.
const cacheOptions = { next: { revalidate: 3600 } } as const;

// The list endpoints are paginated (at most 100 per page), so read every page.
async function readAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await api<Paginated<T>>(`${path}?page=${page}&limit=${MAX_LIMIT}`, cacheOptions);
    items.push(...result.data);
    totalPages = result.meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}

export async function getAllCountries(): Promise<Country[]> {
  const countries = await readAll<Country>('/countries');
  return countries.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAllCities(): Promise<City[]> {
  const cities = await readAll<City>('/cities');
  return cities.sort((a, b) => a.name.localeCompare(b.name));
}

// GET /currencies answers { data: ["EGP", "EUR", ...] }.
export async function getCurrencies(): Promise<string[]> {
  const result = await api<{ data: string[] }>('/currencies', cacheOptions);
  return result.data;
}
