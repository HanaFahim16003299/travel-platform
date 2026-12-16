'use client';
// Tasks 81 + 86 (FLT-01, FLT-08, FLT-09, GEN-08): the moderator edits their own airline. Hana Tarek
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { AirlineDetailsForm } from '@/components/moderator/AirlineDetailsForm';
import { AirlineLogo } from '@/components/moderator/AirlineLogo';
import { BaggagePolicyForm } from '@/components/moderator/BaggagePolicyForm';
import { CancellationPolicyForm } from '@/components/moderator/CancellationPolicyForm';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { airlineErrorMessage } from '@/lib/airline-moderator-errors';
import { getAirline } from '@/lib/airline-moderator-api';
import type { ModeratorAirline } from '@/lib/airline-moderator-api';

export default function AirlineProfilePage() {
  const { user } = useAuth();
  const airlineId = user?.assignedProvider?.providerId ?? '';

  const [airline, setAirline] = useState<ModeratorAirline | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getAirline(airlineId)
      .then((found) => {
        if (active) setAirline(found);
      })
      .catch((err) => {
        if (active) setError(airlineErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [airlineId, reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (loading) return <LoadingState label="Loading your airline..." />;
  if (error || !airline) {
    return <ErrorState title="Could not load your airline" message={error ?? undefined} onRetry={retry} />;
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          {airline.name} <span className="font-mono text-sm text-muted-500">({airline.code})</span>
        </h2>
        <p className="mt-1 text-sm text-muted-500">Edit your airline&apos;s details, logo and policies.</p>
        {!airline.isActive && (
          <p role="status" className="mt-3 rounded-card border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            An administrator has deactivated this airline. Travellers cannot find or book its flights until it is reactivated.
          </p>
        )}
      </div>
      <AirlineDetailsForm airline={airline} onSaved={setAirline} />
      <AirlineLogo airline={airline} onSaved={setAirline} />
      <BaggagePolicyForm airline={airline} onSaved={setAirline} />
      <CancellationPolicyForm airline={airline} onSaved={setAirline} />
    </section>
  );
}