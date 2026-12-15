# Itineraries API

Interactive documentation: `http://localhost:3000/api/docs` (Swagger). General rules (cookies, errors, pagination, images) are in [conventions.md](conventions.md).

Every route below starts with `/api`. Routes marked **user** need a logged-in traveller (role `user`) and only work on the traveller's own itineraries: someone else's itinerary answers 403 or 404. Dates in requests are `YYYY-MM-DD`; dates in responses are ISO strings at UTC midnight.

## Itineraries (ITN-01, ITN-03, ITN-20) — user

| Route | What it does |
|---|---|
| `POST /itineraries` | Create (private by default). Body: `title` (max 100), `description?` (max 2000), `countryIds` (at least one country `_id`), `startDate`, `visibility?` (`private` or `public`), `days?` |
| `GET /itineraries` | My itineraries, most recently updated first. Paginated (`page`, `limit`, `sort`, `order`) |
| `GET /itineraries/:id` | One itinerary with `days`, `cityGroups`, `endDate` and what hangs off it: `activities`, `budgetEntries`, `transportCosts` |
| `PATCH /itineraries/:id` | Edit any field of the create body except `days`, or publish / unpublish with `visibility`. A new `startDate` moves every day |
| `DELETE /itineraries/:id` | Delete it with its activities, budget entries and transport costs |

`cityGroups` (ITN-09) joins consecutive days in the same city: `{ cityId, fromDay, toDay, startDate, endDate, nights, dayIds }`. It is computed on every read.

## Days (ITN-05, ITN-07, ITN-08) — user

Maximum 60 days. The server sets `dayNumber` and `date`; the client never sends them.

| Route | What it does |
|---|---|
| `POST /itineraries/:id/days` | Add a day. Body: `cityId`, `title?` (max 120), `notes?` (max 2000), `position?` (1-based; default: append) |
| `PATCH /itineraries/:id/days/:dayId` | Edit `cityId`, `title`, `notes`. An empty title is refused (400) |
| `DELETE /itineraries/:id/days/:dayId` | Delete a day and everything planned on it. Later days move up |
| `PATCH /itineraries/:id/days/reorder` | Body `{ "dayIds": [...] }` with every day id once, in the new order |

## Activities (ITN-10, ITN-12) — user

| Route | What it does |
|---|---|
| `POST /itineraries/:id/days/:dayId/activities` | Add. Body: `name` (max 120), `description` (max 2000), `time?` (`HH:mm`), `cost?` (0 or more), `currency?` (required when there is a cost) |
| `PATCH /activities/:id` | Edit. `time: null` or `cost: null` clears it (clearing the cost clears the currency too) |
| `DELETE /activities/:id` | Delete (its images are removed from disk when no other activity uses them) |
| `POST /activities/:id/images` | Multipart field `image`. JPG or PNG, 5 MB, at most 5 per activity |
| `DELETE /activities/:id/images/:imageId` | `imageId` is the file name at the end of the image url |

Activity `images` are urls such as `/uploads/<file>`.

## Budget (ITN-14) and transport costs (ITN-16) — user

| Route | What it does |
|---|---|
| `POST /itineraries/:id/days/:dayId/budgets` | Add. Body: `category` (`food`, `accommodation`, `inCityTransport`, `activities`), `amount` (0 or more), `currency` |
| `PATCH /budgets/:id` / `DELETE /budgets/:id` | Edit (any of the three fields) / delete |
| `POST /itineraries/:id/transport-costs` | Add. Body: `mode` (max 50), `fromCityId`, `toCityId`, `amount`, `currency`, `dayId` |
| `PATCH /transport-costs/:id` / `DELETE /transport-costs/:id` | Edit / delete |

Currencies must be codes from `GET /currencies`; an unknown code answers 400.

## Budget summary (ITN-14, ITN-18) — user

`GET /itineraries/:id/budget-summary` answers, in the traveller's own currency (the currency of their profile):

```json
{
  "currency": "EUR",
  "rateDate": "2026-12-11",
  "total": 80.1,
  "byCategory": { "food": 20, "accommodation": 6.2, "inCityTransport": 0, "activities": 14, "intercityTransport": 39.9 },
  "byDay": [{ "dayId": "...", "dayNumber": 1, "date": "...", "total": 80.1, "byCategory": { } }],
  "cityGroups": [{ "cityId": "...", "fromDay": 1, "toDay": 1, "dayCount": 1, "total": 80.1 }],
  "unconverted": []
}
```

- Activity costs count under `activities`; transport costs under `intercityTransport`.
- Amounts in another currency are converted with the latest daily exchange rates (`rateDate`). `rateDate` is `null` when no conversion was needed.
- `unconverted` lists amounts that could not be converted (no rate for that currency). They are not in the total.

## Public itineraries (ITN-20, ITN-21)

| Route | What it does |
|---|---|
| `GET /itineraries/public/search` | No login. Filters: `q` (title, country or city), `countryId`, `cityId`, `minDays`, `maxDays`. Paginated. Hidden itineraries and those of deactivated users are left out |
| `GET /itineraries/public/:id` | No login. Read-only view with activities and budget |
| `POST /itineraries/:id/clone` | **user**. Copy a public itinerary (with activities and budget) into the traveller's own private itinerary. Body `title?`, `startDate?` |

## Searching flights and hotels from an itinerary (ITN-25, ITN-26) — user

| Route | What it does |
|---|---|
| `GET /itineraries/:id/hotels?group=1` | Hotels in one city group. Check-in is the group's first day, check-out the day after its last. Also `guests`, `rooms`, `sort` (`price` or `rating`), `page`, `limit` |
| `GET /itineraries/:id/flights?originAirportId=...` | Flights from an origin airport to the city of day 1. Also `tripType`, `departureDate`, `returnDate`, `adults`, `children`, `infants`, `cabinClass` |

## Downloading an itinerary as a PDF (ITN-28) — user, owner only

| Route | What it does |
|---|---|
| `GET /itineraries/:id/pdf` | Returns the itinerary as a PDF file (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="itinerary-<title>.pdf"`) |

The PDF has the title, dates, countries, the budget (total, per category, per city, with the exchange-rate date) and one section per day with its city, notes, activities (time order), budget entries, transport costs and the day total. Totals come from the same budget summary as `GET /itineraries/:id/budget`.

Errors: `400` invalid id, `401` not logged in, `403` the itinerary belongs to someone else (public itineraries are **not** downloadable by others), `404` not found.

Limits: the built-in PDF font only prints Latin letters, digits and common punctuation, so characters such as Arabic, Chinese or emoji are printed as `?`. Activity photos are not embedded (the PDF only says how many photos an activity has).

## Not available yet
- `POST /itineraries/:id/bookings` (ITN-27, optional) does not exist in the backend.
