import { api } from '@/lib/api';
import type { Paginated } from '@/lib/api';

export type AccountRole = 'user' | 'admin' | 'airline_moderator' | 'hotel_moderator';
export type AccountStatus = 'active' | 'suspended' | 'deactivated';
export type ProviderType = 'hotel' | 'airline';

export interface AdminAccount {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AccountRole;
  status: AccountStatus;
  createdAt: string;
  assignedProvider?: { type: ProviderType; providerId: string };
}

export interface AdminProvider {
  _id: string;
  name: string;
  code?: string;
  address?: string;
  starRating?: number;
  isActive: boolean;
  createdAt?: string;
}

export interface CreateModeratorInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  providerType: ProviderType;
  providerId: string;
}

export interface CreateHotelInput {
  name: string;
  description: string;
  cityId: string;
  address: string;
  starRating?: number;
  amenities?: string[];
  checkInTime: string;
  checkOutTime: string;
}

export interface CreateAirlineInput {
  name: string;
  code: string;
  description?: string;
  logo?: string;
  country?: string;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function listAdminAccounts(params: {
  role?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return api<Paginated<AdminAccount>>(`/admin/accounts${toQuery(params)}`);
}

export function suspendAccount(id: string, reason?: string) {
  return api<AdminAccount>(`/admin/accounts/${encodeURIComponent(id)}/suspend`, {
    method: 'PATCH',
    json: reason ? { reason } : {},
  });
}

export function reactivateAccount(id: string) {
  return api<AdminAccount>(`/admin/accounts/${encodeURIComponent(id)}/reactivate`, {
    method: 'PATCH',
  });
}

export function resetUserPassword(id: string) {
  return api<{ temporaryPassword: string; message?: string }>(
    `/admin/users/${encodeURIComponent(id)}/reset-password`,
    { method: 'POST' },
  );
}

export function createModerator(input: CreateModeratorInput) {
  return api<AdminAccount>('/admin/moderators', { method: 'POST', json: input });
}

export function listAdminProviders(
  type: ProviderType,
  params: { search?: string; page?: number; limit?: number },
) {
  return api<Paginated<AdminProvider>>(`/admin/providers/${type}${toQuery(params)}`);
}

export function setProviderActive(type: ProviderType, id: string, active: boolean) {
  const action = active ? 'reactivate' : 'deactivate';
  return api<AdminProvider>(`/admin/providers/${type}/${encodeURIComponent(id)}/${action}`, {
    method: 'PATCH',
  });
}

export function createHotelProfile(input: CreateHotelInput) {
  return api<AdminProvider>('/hotels', { method: 'POST', json: input });
}

export function createAirlineProfile(input: CreateAirlineInput) {
  return api<AdminProvider>('/airlines', { method: 'POST', json: input });
}
