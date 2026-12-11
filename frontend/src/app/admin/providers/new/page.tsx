'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createAirlineProfile, createHotelProfile } from '@/lib/admin-api';
import type { ProviderType } from '@/lib/admin-api';
import { ApiError } from '@/lib/api';
import { ImageUploader, uploadImageFile } from '@/components/shared/ImageUploader';
import { CitySelect, CountrySelect } from '@/components/shared/ReferenceSelects';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';

export default function CreateProviderPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [tab, setTab] = useState<ProviderType>('hotel');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hotel state (HTL-01)
  const [hotelName, setHotelName] = useState('');
  const [hotelDescription, setHotelDescription] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [cityId, setCityId] = useState('');
  const [address, setAddress] = useState('');
  const [starRating, setStarRating] = useState('4');
  const [amenities, setAmenities] = useState('wifi, pool');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('11:00');

  // Airline state (FLT-01)
  const [airlineName, setAirlineName] = useState('');
  const [airlineCode, setAirlineCode] = useState('');
  const [airlineDescription, setAirlineDescription] = useState('');
  const [airlineCountry, setAirlineCountry] = useState('');
  const [airlineLogoFiles, setAirlineLogoFiles] = useState<File[]>([]);

  const handleHotelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createHotelProfile({
        name: hotelName.trim(),
        description: hotelDescription.trim(),
        cityId,
        address: address.trim(),
        starRating: starRating ? Number(starRating) : undefined,
        amenities: amenities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        checkInTime,
        checkOutTime,
      });
      showToast('Hotel profile created', 'success');
      router.push('/admin/providers');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create hotel.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAirlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await createAirlineProfile({
        name: airlineName.trim(),
        code: airlineCode.trim().toUpperCase(),
        description: airlineDescription.trim() || undefined,
        country: airlineCountry.trim() || undefined,
      });
      if (airlineLogoFiles[0]) {
        await uploadImageFile(
          `/airlines/${encodeURIComponent(created._id)}/logo`,
          airlineLogoFiles[0],
          'image',
        );
      }
      showToast('Airline profile created', 'success');
      router.push('/admin/providers');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create airline.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-card border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Create {tab === 'hotel' ? 'Hotel (HTL-01)' : 'Airline (FLT-01)'}
          </h2>
          <p className="text-sm text-muted-500">
            Only administrators can create new hotel or airline profiles.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant={tab === 'hotel' ? 'primary' : 'secondary'}
            size="small"
            onClick={() => {
              setTab('hotel');
              setError(null);
            }}
          >
            Hotel
          </Button>
          <Button
            variant={tab === 'airline' ? 'primary' : 'secondary'}
            size="small"
            onClick={() => {
              setTab('airline');
              setError(null);
            }}
          >
            Airline
          </Button>
        </div>
      </div>

      {tab === 'hotel' ? (
        <form onSubmit={(e) => void handleHotelSubmit(e)} className="space-y-4">
          <Input
            label="Hotel name"
            required
            value={hotelName}
            onChange={(e) => setHotelName(e.target.value)}
          />

          <div className="flex flex-col gap-1">
            <label htmlFor="hotel-desc" className="text-sm font-medium">
              Description <span className="text-danger-600">*</span>
            </label>
            <textarea
              id="hotel-desc"
              required
              rows={3}
              value={hotelDescription}
              onChange={(e) => setHotelDescription(e.target.value)}
              className="w-full rounded-card border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-2 focus:outline-primary-600"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <CountrySelect
              label="Country"
              value={countryCode}
              onChange={(v) => {
                setCountryCode(v);
                setCityId('');
              }}
            />
            <CitySelect
              label="City"
              required
              countryCode={countryCode || undefined}
              value={cityId}
              onChange={setCityId}
            />
          </div>

          <Input
            label="Address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Star rating (1–5)"
              type="number"
              min={1}
              max={5}
              value={starRating}
              onChange={(e) => setStarRating(e.target.value)}
            />
            <Input
              label="Check-in time (HH:mm)"
              required
              pattern="^([01]\d|2[0-3]):[0-5]\d$"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
            />
            <Input
              label="Check-out time (HH:mm)"
              required
              pattern="^([01]\d|2[0-3]):[0-5]\d$"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
            />
          </div>

          <Input
            label="Amenities (comma-separated)"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
          />

          {error && (
            <p role="alert" className="text-sm text-danger-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => router.push('/admin/providers')}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create hotel
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={(e) => void handleAirlineSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Airline name"
              required
              value={airlineName}
              onChange={(e) => setAirlineName(e.target.value)}
            />
            <Input
              label="IATA/ICAO code (2–3 chars)"
              required
              minLength={2}
              maxLength={3}
              value={airlineCode}
              onChange={(e) => setAirlineCode(e.target.value)}
            />
          </div>

          <Input
            label="Country"
            value={airlineCountry}
            onChange={(e) => setAirlineCountry(e.target.value)}
          />

          <Input
            label="Description"
            value={airlineDescription}
            onChange={(e) => setAirlineDescription(e.target.value)}
          />

          <ImageUploader
            label="Airline logo (optional)"
            maxFiles={1}
            files={airlineLogoFiles}
            onChange={setAirlineLogoFiles}
            disabled={submitting}
          />

          {error && (
            <p role="alert" className="text-sm text-danger-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => router.push('/admin/providers')}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create airline
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
