# Evaluation seed

Synthetic data for the "Seeds Req" list. Run every command from `backend/`.
**D** is the evaluation date: pass `--date=YYYY-MM-DD` (default: today in Egypt).

| Command | What it creates | When |
| --- | --- | --- |
| `npm run seed -- --date=D` | accounts, airlines, flights, hotels, rooms, past stays, reviews, posts, itineraries, reports, logs | on an empty database |
| `npm run seed:bookings -- --date=D` | FB1-FB5, FB7, HB2-HB6, payments, refunds, notifications (needs the Stripe **test** keys) | right after `seed` |
| `npm run seed:reapply -- --date=D` | U4 lock (15 min), HOLD-F5 (10 min), expired U2 session | just before the evaluation |
| `npm run seed:reset -- --db=<database name>` | deletes everything except the admin and the reference data | before seeding again |

Use the same `--date` for `seed` and `seed:bookings`.

## Accounts

A1 is the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. All other accounts are
`<id>@seed.example.com` (for example `u1@seed.example.com`); their test password is
`SEED_PASSWORD` in `src/seed/seed.config.ts`.

U1 main, U2 second, U3 suspended, U4 locked, U5 disposable, U6 to suspend, U7 password reset,
M1 Nile Wings (AL1), M2 Sky Delta (AL2), M3 Nile Grand Hotel (H1), M4 Garden City Inn (H2),
M5 Desert Air (AL4).

## Where to find things

- F1-F11 are flight numbers NW101-NW107, SK201, DA401, SK210, SK211.
- EMPTY route: Tokyo (HND) to Riyadh (RUH).
- Upload test files: `data/seed/images` and `data/seed/generated`.
- MOD1: post P6 and the comment on "Packing light for Paris" are not reported.
- P16 ("Tokyo on foot") is the published post that row U6 asks for.

## Differences from the list

- HB1, FB6 and the review stays are in the past, so they are stored directly without a Stripe payment.
- NOT1 sends the "schedule changed" message without changing the times of the flight.
- Not created by the script: FXF (a way to make the exchange rate call fail) and BUILD (saved `next build` output).
