'use client';
// Task 72 (HTL-01, HTL-09, HTL-10, GEN-08): the moderator edits their own hotel. Hana Tarek
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { moderatorErrorMessage } from '@/lib/moderator-errors';
import { getHotel } from '@/lib/hotel-moderator-api';
import { HotelDetailsForm } from '@/components/moderator/HotelDetailsForm';
import type { ModeratorHotel } from '@/lib/hotel-moderator-api';
import { HotelPoliciesForm } from '@/components/moderator/HotelPoliciesForm';
import { HotelPhotos } from '@/components/moderator/HotelPhotos';
export default function HotelProfilePage() {
  const { user } = useAuth();
  const hotelId = user?.assignedProvider?.providerId ?? '';

  const [hotel, setHotel] = useState<ModeratorHotel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getHotel(hotelId)
      .then((found) => {
        if (active) setHotel(found);
      })
      .catch((err) => {
        if (active) setError(moderatorErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hotelId, reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (loading) return <LoadingState label="Loading your hotel..." />;
  if (error || !hotel) {
    return <ErrorState title="Could not load your hotel" message={error ?? undefined} onRetry={retry} />;
  }

return (
  <section className="space-y-6">
    <div>
      <h2 className="text-lg font-semibold text-gray-900">{hotel.name}</h2>
      <p className="mt-1 text-sm text-muted-500">Edit your hotel&apos;s details, policies and photos.</p>
    </div>
    <HotelDetailsForm hotel={hotel} onSaved={setHotel} />
    <HotelPoliciesForm hotel={hotel} onSaved={setHotel} />
    <HotelPhotos hotel={hotel} onSaved={setHotel} />
  </section>
);
}