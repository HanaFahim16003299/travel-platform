// API calls for the airline moderator dashboard: Hana Tarek (Milestone 2, MA)
import { api } from '@/lib/api';

const id = (value: string) => encodeURIComponent(value);

export interface BaggagePolicy {
  carryOnBags: number;
  checkedBags: number;
  checkedBagWeightKg: number;
  carryOnWeightKg?: number;
  extraBagPrice?: number;
  maxExtraBags: number;
}

export interface AirlineCancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface CancellationPolicy {
  refundable: boolean;
  cancellationFee: number;
  cancellationDeadlineHours: number;
  refundPercentage: number;
  tiers: AirlineCancellationTier[];
}

export interface ModeratorAirline {
  _id: string;
  name: string;
  code: string;
  description?: string;
  logo?: string;
  country?: string;
  baggagePolicy: BaggagePolicy;
  cancellationPolicy: CancellationPolicy;
  isActive: boolean;
}

export type UpdateAirlineInput = Partial<Pick<ModeratorAirline, 'name' | 'code' | 'description' | 'country'>>;

export function getAirline(airlineId: string) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}`);
}

export function updateAirline(airlineId: string, input: UpdateAirlineInput) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}`, { method: 'PATCH', json: input });
}

export function updateBaggagePolicy(airlineId: string, input: Partial<BaggagePolicy>) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/baggage-policy`, { method: 'PUT', json: input });
}

export function updateCancellationPolicy(airlineId: string, input: Partial<CancellationPolicy>) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/cancellation-policy`, { method: 'PUT', json: input });
}
export function deleteAirlineLogo(airlineId: string) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/logo`, { method: 'DELETE' });
}