# S1 Shared Widgets & Helpers — Team Hand-over Guide

All shared widgets for Milestone 2 live under `frontend/src/components/shared/`, `frontend/src/components/ui/`, and `frontend/src/lib/`.

## 1. Reference Data Selects (`@/components/shared/ReferenceSelects`)
- **`CountrySelect`**: Loads `GET /api/countries?limit=100` (returns 2-letter `countryCode`). Props: `label`, `value`, `onChange`, `error`, `required`.
- **`CitySelect`**: Loads `GET /api/cities?limit=100` (pass optional `countryCode` to filter by country).
- **`CurrencySelect`**: Loads `GET /api/currencies`.
- **`AirportAutocomplete`**: Debounced search against `GET /api/airports?q=...&limit=10`. Calls `onSelect(airport)` with `{ _id, iataCode, name, timeZone }`.

```tsx
<CountrySelect label="Country" value={countryCode} onChange={setCountryCode} />
<CitySelect label="City" countryCode={countryCode} value={cityId} onChange={setCityId} />
<AirportAutocomplete label="Departure" value={airportId} onSelect={(a) => setAirportId(a._id)} />
```

## 2. Image Uploader (`@/components/shared/ImageUploader`)
Validates `JPG`/`PNG` up to `5 MB` per file (`GEN-08`). Also exports `validateImageFile(file)` and `uploadImageFile(endpoint, file, fieldName = 'image')`.

```tsx
<ImageUploader label="Photos" maxFiles={5} files={files} onChange={setFiles} />
```

## 3. Notifications Bell (`@/components/shared/NotificationsBell`)
Renders the bell icon with unread badge, dropdown list, single-item mark-read (`PATCH /api/notifications/:id/read`), and mark-all-read (`PATCH /api/notifications/read-all`).

```tsx
<NotificationsBell />
```

## 4. Pagination (`@/components/ui/Pagination`)
Matches `{ data, meta: { total, page, limit, totalPages } }` (10 per page). Pass `getHref` for server/URL pages or `onPageChange` for client tables.

```tsx
<Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPageChange={setPage} />
```

## 5. Airport Time Zone Helpers (`@/lib/timezone`)
- `formatInTimeZone(iso, timeZone)` — full date + time in the airport's IANA time zone (falls back to `UTC`).
- `formatTimeInZone(iso, timeZone)` — `HH:mm`.
- `formatFlightLegTime(iso, airportCode, timeZone)` — e.g. `14:30 (CAI · EET)`.

## 6. Empty / Loading / Error States (`@/components/ui/StateViews`)
Exports `EmptyState`, `Spinner`, `Skeleton`, `LoadingState`, and `ErrorState` (with optional `onRetry`).
