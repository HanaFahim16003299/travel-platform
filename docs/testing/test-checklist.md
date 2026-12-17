# Full System Test Plan and Checklist

**Goal:** prove that every role can do what it should, and cannot do what it should not, on a fresh database.

**Approach:** automated checks first, then manual tests in the order below, because each part creates the data the next part needs. Expected results were written from the code on `develop` at `03bf51a` (17 Dec 2026). Nothing in the manual part has been run yet.

**Stack:** NestJS 12, MongoDB, Stripe test mode, Next.js 16, Vitest.

**Setup help:** installation, `.env` values, Stripe CLI and the bug report template are in the project file `reports/e2e-test-guide.md`. Where that guide and this file disagree, use this file (see "Corrections" near the end).

## How to use it

- Tick a box only when the result matches **exactly**. If not, leave it empty and write `FAIL` and the bug number next to it.
- **P0** = the product is broken without it. **P1** = important. **P2** = polish. Run all P0 first if time is short.
- **[API]** = the screen blocks this, so send it from Swagger (`http://localhost:3000/api/docs`). Log in first with `POST /auth/login` in the same browser.
- Every backend error should have the shape `{ statusCode, error, message, path, timestamp }`.

## Global rules (true in every test)

- Hotels and flights are priced in USD. Passwords have 8 to 64 characters, with at least one letter and one digit.
- Images: JPG or PNG, 5 MB at most, checked by real content, not by file name.
- Lists show 10 items per page by default.
- Unpaid holds last 10 minutes for hotels. Flights use `FLIGHT_HOLD_MINUTES` (default 10). Background jobs run every minute, so wait up to one extra minute.
- Only the Stripe **webhook** confirms a booking, so `stripe listen` must be running.
- Cached pages: post and author pages refresh after 60 seconds, public itineraries after 5 minutes. Reload twice after that time before calling it a bug.

## Where to look hardest

The five places most likely to hurt a real user:

1. Two people buying the last room or seat at the same moment (BOOK-11, FBOOK-17).
2. Money arriving after the hold expired (PAY-10).
3. Seeing or changing someone else's data by editing the URL or id (Part 12).
4. Local times and time zones (FMOD-04, FMOD-05).
5. Totals and refunds that are off by a cent (PAY-13, REF-02).

## Test levels and coverage

| Level | What it covers | State today |
|---|---|---|
| Unit (Vitest, backend) | Prices, refund rules, passenger rules, guards, DTOs, holds | 81 files, 507 tests, all pass (run 17 Dec 2026) |
| Integration (real database and HTTP) | Transactions, unique indexes, webhook | **Gap:** a `test:e2e` script exists, but there is no `backend/test` folder |
| Frontend component tests | Forms and error messages | **Gap:** no frontend test setup |
| End to end | Full user journeys | Manual, this file |

Best next automation, in this order: book, pay by signed webhook and confirm; two users racing for one room; another user's booking id is refused.

---

## Part 0. Fresh start

- [ ] **SET-01** (P0) Run `npm test`, `npm run lint` and `npm run build` in `backend` → tests pass, lint has 0 errors, build passes.
- [ ] **SET-02** (P0) Run `npm run lint` and `npm run build` in `frontend` → 0 errors.
- [ ] **SET-03** (P0) Start the backend on the empty database → log says `Admin account created for ...` and `Reference data ready: 8 countries, 9 cities, 9 airports, 8 attractions`.
- [ ] **SET-04** (P0) Restart the backend → no second admin, and the reference counts stay the same.
- [ ] **SET-05** (P1) Change `ADMIN_PASSWORD` in `.env` and restart → the old password still works, because an existing admin is never changed. Put the value back.
- [ ] **SET-06** (P0) Start the frontend and open `http://localhost:3001` → home page loads, no red errors in the browser console.
- [ ] **SET-07** (P0) Run `stripe listen --forward-to localhost:3000/api/payments/webhook` → prints a `whsec_...` that matches `STRIPE_WEBHOOK_SECRET`.
- [ ] **SET-08** (P0) Run `git status` → no `.env` file is listed.

## Part 1. Reference data

- [ ] **DATA-01** (P0) **[API]** `GET /countries`, `/cities`, `/airports`, `/attractions` without login → 8, 9, 9 and 8 records.
- [ ] **DATA-02** (P1) **[API]** `GET /cities?countryCode=eg` → only Egyptian cities (lower case works).
- [ ] **DATA-03** (P1) **[API]** `GET /cities?countryCode=EGY` → 400.
- [ ] **DATA-04** (P1) In flight search type `cai`, then `Luxor` → CAI, then LXR is suggested. Nonsense text shows no match and no crash.
- [ ] **DATA-05** (P2) **[API]** `GET /airports/123` → 400. A valid but unknown id → 404.

## Part 2. Accounts and login

### Register

- [ ] **AUTH-01** (P0) Register with valid data → "Welcome!" message and already logged in as a traveler.
- [ ] **AUTH-02** (P0) Same email again, also in CAPITALS → "This email is already registered".
- [ ] **AUTH-03** (P0) Passwords `abc1234` (7 characters), `abcdefgh` (no digit), `12345678` (no letter) → each rejected.
- [ ] **AUTH-04** (P1) Password `abcdefg1` (8 characters) and one of 64 → accepted. 65 characters → rejected.
- [ ] **AUTH-05** (P1) Empty names, 51-character name, bad email, different confirmation, terms not ticked → a message for each field and no request is sent.
- [ ] **AUTH-06** (P0) **[API]** Register with an extra `"role": "admin"` → 400, nobody becomes admin.

### Login, session, logout

- [ ] **AUTH-07** (P0) Log in as each role → traveler goes to `/`, admin to `/admin`, hotel moderator to `/moderator/hotel`, flight moderator to `/moderator/airline`.
- [ ] **AUTH-08** (P0) Wrong password, then an unknown email → the same text both times: "Invalid email or password".
- [ ] **AUTH-09** (P0) Five wrong passwords, then the right one → "Account temporarily locked" with the minutes left (15 by default).
- [ ] **AUTH-10** (P1) Four wrong, one right, one wrong → not locked, because success restarts the counter.
- [ ] **AUTH-11** (P0) Log out, then open a private page → sent to login.
- [ ] **AUTH-12** (P1) As a guest open `/bookings/hotels`, then log in → you return to that page.
- [ ] **AUTH-13** (P0) Open `/login?next=https://example.com` and `/login?next=//example.com`, then log in → you stay on our site.
- [ ] **AUTH-14** (P1) Set `JWT_EXPIRES_MINUTES=1`, restart, log in, stay idle for over a minute, then click something private → asked to log in again. Put 30 back.
- [ ] **AUTH-15** (P1) F12 > Application > Cookies → `access_token` and `refresh_token` are HttpOnly and Secure.

### Change password

- [ ] **AUTH-16** (P0) Wrong current password → "That password is not correct", and you stay logged in.
- [ ] **AUTH-17** (P1) New password equal to the old one, weak, or not matching → rejected.
- [ ] **AUTH-18** (P0) Change it while also logged in on a second browser → this browser stays in, the second is logged out, the old password stops working.

## Part 3. Admin: creating the data

- [ ] **ADM-01** (P0) Create hotel "Nile Hotel", Egypt, Cairo, 4 stars, check-in 14:00, check-out 11:00 → appears in Providers.
- [ ] **ADM-02** (P1) Same name in the same city → "Hotel already exists in this city".
- [ ] **ADM-03** (P1) Empty name, 0 or 6 stars, time `25:00` → rejected.
- [ ] **ADM-04** (P0) Create airline "Test Air", code `TA`, with a PNG logo → appears with its logo.
- [ ] **ADM-05** (P1) Airline code of 1 character → rejected. **[API]** 4 characters → 400.
- [ ] **ADM-06** (P0) Create a moderator for Nile Hotel and one for Test Air. You type the temporary password yourself → both created.
- [ ] **ADM-07** (P0) Create a second moderator for Nile Hotel → "This provider already has a moderator".
- [ ] **ADM-08** (P1) Use an existing email, then a weak password → both rejected with clear messages.
- [ ] **ADM-09** (P1) Accounts: search by email, first name and full name; filter by role and status → correct rows only. No match shows "No accounts found".
- [ ] **ADM-10** (P1) With more than 10 accounts → page 2 works and no row repeats.

## Part 4. Hotel moderator

Also create a second hotel as admin. The permission tests need it.

- [ ] **HMOD-01** (P0) First login with the temporary password → forced to "Choose a new password". Typing another URL brings you back.
- [ ] **HMOD-02** (P0) **[API]** Before changing it, `GET /users/me` → 403 "You must change your password before continuing".
- [ ] **HMOD-03** (P0) Choose a new password → you can open the hotel dashboard.
- [ ] **HMOD-04** (P1) Edit address, stars and amenities → the public hotel page shows the change.
- [ ] **HMOD-05** (P0) Add cancellation tiers: 7 days = 100%, 2 days = 50% → saved and shown to guests.
- [ ] **HMOD-06** (P1) Two tiers with the same days, refund 101, days -1 or 1.5 → each rejected.
- [ ] **HMOD-07** (P0) Add "Room 101" (double, 1 bed, 2 adults, 1 child, 100) and "Room 102" (suite, 2 beds, 4 adults, 250) → both listed. Each record is **one physical room**, not a type with a quantity.
- [ ] **HMOD-08** (P1) Duplicate room name, price 0, price 10.999, 0 beds, 0 adults → each rejected.
- [ ] **HMOD-09** (P0) Before opening any dates, search as a guest → the hotel is **not** found.
- [ ] **HMOD-10** (P0) Manage dates: open the next 60 nights for both rooms → Room status shows them available.
- [ ] **HMOD-11** (P0) In a later month, open the 1st to the 4th → 3 nights open. The check-out day is not a night.
- [ ] **HMOD-12** (P1) Open nights that overlap open ones → "already open". Past dates, or end before start → rejected.
- [ ] **HMOD-13** (P0) Block 2 nights of Room 102 → guests cannot book any stay that touches them. Unblock → bookable again.
- [ ] **HMOD-14** (P1) Remove open nights → no longer bookable. Block nights that were never opened → rejected.
- [ ] **HMOD-15** (P0) After BOOK-01, block or remove a booked night → "Some nights in this range are reserved; nothing was changed".
- [ ] **HMOD-16** (P1) After BOOK-01, deactivate the booked room → refused. Delete it → "deactivate it instead of deleting".
- [ ] **HMOD-17** (P1) Deactivate an unbooked room → not offered to guests. Reactivate → back. Delete a never-booked room → gone.
- [ ] **HMOD-18** (P0) Reservations after BOOK-01 → guest name, dates and status. Expired ones appear only when you filter by Expired.
- [ ] **HMOD-19** (P1) Room status after BOOK-01 → the night is booked, with the booking reference. More than 31 nights → rejected.

### Images (the same rules everywhere)

- [ ] **IMG-01** (P0) Upload a JPG and a PNG hotel photo → both still display after reload.
- [ ] **IMG-02** (P0) Upload a text file renamed to `.png` → rejected.
- [ ] **IMG-03** (P1) Upload a file over 5 MB, then a GIF → rejected with a clear message.
- [ ] **IMG-04** (P1) Try a 6th photo → blocked (maximum 5). Remove one → you can add again.
- [ ] **IMG-05** (P1) Repeat IMG-01 and IMG-02 for an airline logo, a blog post and an itinerary activity.

## Part 5. Flight moderator

Also create a second airline as admin.

- [ ] **FMOD-01** (P0) First login → the same forced password change as HMOD-01.
- [ ] **FMOD-02** (P0) Baggage policy: extra bag price 30, maximum 2. Cancellation tiers: 7 days = 100%, 2 days = 50% → saved.
- [ ] **FMOD-03** (P1) Extra bag price 0, negative bags, two tiers with the same days → rejected.
- [ ] **FMOD-04** (P0) Create TA100 CAI → DXB in 10 days, Economy, 50 seats at 200 → times show as typed, each in its own airport's local time.
- [ ] **FMOD-05** (P1) Create a JFK → HND flight that lands the next day → dates and duration are correct.
- [ ] **FMOD-06** (P0) Create TA101 DXB → CAI in 15 days, Economy at 200 and Business at 600 → saved.
- [ ] **FMOD-07** (P0) Same airport twice, arrival before departure, departure in the past → each rejected.
- [ ] **FMOD-08** (P1) TA100 again on the same day → "Flight number already exists for this airline on that date". Another day → allowed.
- [ ] **FMOD-09** (P1) No cabin, the same class twice, 0 seats, price 0, bag weight 0 → each rejected.
- [ ] **FMOD-10** (P0) After 3 seats are sold, set capacity to 2 → refused. Set it to 3 → allowed, 0 left.
- [ ] **FMOD-11** (P0) After a paid booking, change the time → saved, and the traveler is notified of the new times.
- [ ] **FMOD-12** (P1) After a booking, change an airport → "Airports cannot be changed once the flight has bookings".
- [ ] **FMOD-13** (P0) Flight bookings and passenger CSV → paid passengers are listed. The CSV opens in Excel and has no passport number or birth date.
- [ ] **FMOD-14** (P0) Cancel a flight that has one paid booking and one unpaid hold → the paid one is cancelled with a **full** refund whatever the policy says, the hold is released, and the traveler is notified.
- [ ] **FMOD-15** (P1) Edit or cancel a departed flight → refused.

## Part 6. Hotel search and booking (traveler)

### Search

- [ ] **HSRCH-01** (P0) Search `Cairo`, then `Egypt`, with open dates → Nile Hotel in both.
- [ ] **HSRCH-02** (P0) Missing dates, past check-in, check-out equal to check-in, 1-letter destination → message, no crash.
- [ ] **HSRCH-03** (P0) More guests than the rooms can take, then 3 rooms when only 2 are free → hotel not shown.
- [ ] **HSRCH-04** (P1) Price filters around 100 → correct. Minimum above maximum → error.
- [ ] **HSRCH-05** (P1) Minimum rating 4 → hotels with no reviews are hidden. Sort by price and rating, both ways → correct order.
- [ ] **HSRCH-06** (P1) Unknown city → "No hotels found". Copy the results URL to a new tab → same results.
- [ ] **HSRCH-07** (P1) Open a hotel as a guest → details, photos, policies and reviews are visible. Booking asks for login.

### Booking

- [ ] **BOOK-01** (P0) Book Room 101 for 2 nights, 2 adults → total 200, Pending Payment with a deadline. Pay (PAY-01) → Confirmed with a reference.
- [ ] **BOOK-02** (P0) Book both rooms together → one booking with the sum of both prices.
- [ ] **BOOK-03** (P0) No room, or 0 adults everywhere → "Choose at least one room" / "At least one adult is needed".
- [ ] **BOOK-04** (P1) **[API]** Guests above the room's limit, the same room twice, child age 18 → each refused with 400.
- [ ] **BOOK-05** (P0) Dates that touch a blocked, booked or unopened night → that room is not offered.
- [ ] **BOOK-06** (P0) Guest A leaves on the 4th, guest B arrives on the 4th → both allowed.
- [ ] **BOOK-07** (P0) Leave a booking unpaid past the deadline → Expired, and the room can be booked again.
- [ ] **BOOK-08** (P1) Hotel bookings tabs → Pending and Confirmed in Upcoming, Completed in Past, Cancelled and Expired in Cancelled.
- [ ] **BOOK-09** (P1) The moderator raises the price after the booking → the existing booking keeps its price.
- [ ] **BOOK-10** (P1) The moderator changes the refund tiers after the booking → the existing booking keeps the old policy.
- [ ] **BOOK-11** (P0) Two travelers press Book for the same room and dates together → one succeeds. The other gets a message and a refreshed room list.

## Part 7. Flight search and booking (traveler)

### Search

- [ ] **FSRCH-01** (P0) One way CAI → DXB on TA100's date → TA100 with price, local times and logo.
- [ ] **FSRCH-02** (P0) Same airports, missing airport, return before departure → message on the form.
- [ ] **FSRCH-03** (P0) 10 passengers, or more infants than adults → rejected.
- [ ] **FSRCH-04** (P1) Cabin, price filters, every sort order, and Swap → correct.
- [ ] **FSRCH-05** (P1) More passengers than seats left → flight not offered.
- [ ] **FSRCH-06** (P0) Cancelled and departed flights, and flights of a deactivated airline → never shown.
- [ ] **FSRCH-07** (P1) Put `?from=abc&to=xyz` in the URL → friendly message, not a crash.
- [ ] **FSRCH-08** (P2) Press Round-trip, leave both dates empty, search → you should be asked for dates. From the code I expect this to **fail** (see "Likely bugs").

### One way

- [ ] **FBOOK-01** (P0) Book 1 adult in Economy on TA100 → total 200. "Hold seats and continue" shows a deadline, and available seats go down by 1.
- [ ] **FBOOK-02** (P0) 1 adult, 1 child, 1 infant, 1 extra bag → 200 + 200 + 20 + 30 = **450**, and only 2 seats used.
- [ ] **FBOOK-03** (P0) Only a child, then 2 infants with 1 adult → rejected.
- [ ] **FBOOK-04** (P0) Passenger type does not match the birth date, or birth date after the flight → rejected with the passenger's name.
- [ ] **FBOOK-05** (P1) Someone who turns 2, or 12, exactly on the flight date → counts as a child, or an adult.
- [ ] **FBOOK-06** (P1) The same passport number twice, also in different letter case → rejected.
- [ ] **FBOOK-07** (P1) 3 extra bags when the maximum is 2 → rejected.
- [ ] **FBOOK-08** (P0) Continue without accepting the policies → not possible.
- [ ] **FBOOK-09** (P0) Let a hold run out → Expired, seats return, checkout says to start again.
- [ ] **FBOOK-10** (P1) Hold seats for 2 bookings, then try a 3rd → refused until you pay for one or one expires.
- [ ] **FBOOK-11** (P1) Open checkout, let the moderator change the price, then hold → message that the price changed. After a reload the new total shows.
- [ ] **FBOOK-12** (P0) Confirmed booking → the e-ticket PDF has the right names, flight, times and reference. An unpaid booking has no e-ticket.

### Round trip

- [ ] **FBOOK-13** (P0) Search with a return date, choose TA100 and TA101, press "Book round trip" → **one** booking with 2 flights, 1 reference and 1 payment for both fares.
- [ ] **FBOOK-14** (P0) One extra bag on a round trip → charged on both flights.
- [ ] **FBOOK-15** (P0) Choose a return that leaves before the outbound lands → warning and no Book button.
- [ ] **FBOOK-16** (P1) "Clear selection" empties your choice. A child who turns 12 between the two flights → asked to book them separately.
- [ ] **FBOOK-17** (P0) With one seat left, two travelers press Hold together → one succeeds, the other is told there are not enough seats. Seats never go below 0.

## Part 8. Payments

Test cards: success `4242 4242 4242 4242`, declined `4000 0000 0000 0002`, no funds `4000 0000 0000 9995`, extra check `4000 0025 0000 3155`. Use any future date and any CVC. Never use a real card.

- [ ] **PAY-01** (P0) Pay a hotel booking with 4242 → "Checking payment", then Confirmed. Stripe CLI shows `payment_intent.succeeded` and `[200]`.
- [ ] **PAY-02** (P0) The same for a flight booking.
- [ ] **PAY-03** (P0) Declined card → clear message, booking not confirmed. Try again with 4242 inside the deadline → Confirmed.
- [ ] **PAY-04** (P1) No-funds card → a clear message. Extra-check card → Stripe's window opens; approving works, refusing does not confirm.
- [ ] **PAY-05** (P0) Double-click Pay → charged once in the Stripe dashboard.
- [ ] **PAY-06** (P0) Refresh in the middle of checkout → you can still pay, and there is only one payment.
- [ ] **PAY-07** (P0) Open checkout of a paid booking → no way to pay again. **[API]** `POST /payments` again → 409.
- [ ] **PAY-08** (P0) **[API]** `POST /payments/webhook` with no `stripe-signature`, then with a fake one → 400 both times, and no booking changes.
- [ ] **PAY-09** (P0) `stripe events resend <evt_id>` for a finished payment → nothing changes, no second notification.
- [ ] **PAY-10** (P0) Stop `stripe listen`, pay, wait until the hold expires, start it again and resend the event → the booking stays Expired, the money is refunded automatically, and you are notified.
- [ ] **PAY-11** (P1) Stop `stripe listen` and pay → after about 30 seconds "Payment is unconfirmed" with "Check status". Start it, resend the event, check → Confirmed.
- [ ] **PAY-12** (P1) Remove `STRIPE_SECRET_KEY`, restart, try to pay → clear error, no crash. Put it back.
- [ ] **PAY-13** (P0) Book a room priced 33.33 for 3 nights → 99.99 on our page and in Stripe.

## Part 9. Cancellation, refunds, notifications

- [ ] **REF-01** (P0) Cancel a hotel stay 10 days ahead → the quote says 100%. Confirm → Cancelled, refund in Stripe, the room is free again.
- [ ] **REF-02** (P0) Cancel 3 days ahead → 50%, correct to the cent. Cancel 1 day ahead → told you get no refund before you confirm.
- [ ] **REF-03** (P0) Cancel just over 7 days before, then just under → 100%, then 50%. Hotel days are counted to midnight UTC of the check-in date.
- [ ] **REF-04** (P0) Repeat REF-01 and REF-02 for a flight → seats come back. A round trip uses the first flight's policy for the whole price.
- [ ] **REF-05** (P1) Ask for the quote, then keep the booking → nothing changed.
- [ ] **REF-06** (P0) **[API]** Cancel after check-in or departure, and cancel an unpaid booking → refused.
- [ ] **REF-07** (P1) Cancel the same booking in two tabs → refunded once only.
- [ ] **REF-08** (P1) Open the refund details → amount, status and Stripe reference match the dashboard.
- [ ] **NOT-01** (P1) Open the bell after paying, cancelling and being refunded → the messages are right, and so is the unread number.
- [ ] **NOT-02** (P2) Mark one as read, then all → the number drops, also after reload.

## Part 10. Reviews, blog, itineraries

### Reviews

To finish a stay without waiting: in MongoDB Compass, on **your test database**, set that booking's `checkIn` and `checkOut` to past dates. Within a minute or so it becomes Completed. For a flight booking, put `departureAt` of every segment in the past.

- [ ] **REV-01** (P0) Confirmed stay → no review form. Completed stay → review saved and the hotel's rating updates.
- [ ] **REV-02** (P0) **[API]** A second review for the same stay → refused.
- [ ] **REV-03** (P1) No stars → message. 1000 characters → accepted. **[API]** 1001 characters, or rating 6 → 400.
- [ ] **REV-04** (P1) Edit 5 stars to 3, then delete → the average and the count are right each time.
- [ ] **REV-05** (P1) Edit a review and **empty the comment** → the comment should disappear. From the code I expect this to **fail** (see "Likely bugs").

### Blog

- [ ] **BLOG-01** (P0) Publish a post with tags and an image → in `/blog`, on its tag page and on your author page.
- [ ] **BLOG-02** (P0) Save as draft → only in My posts. Another user opening its URL gets not found.
- [ ] **BLOG-03** (P1) Empty title, 6 tags, a 31-character tag → rejected. 100-character title and 5 tags → accepted.
- [ ] **BLOG-04** (P0) Write `<script>alert(1)</script>` as title, body and comment → shown as plain text, nothing runs.
- [ ] **BLOG-05** (P1) Edit, move back to drafts, delete → each visible after the cache time. Deleting also removes comments and likes.
- [ ] **BLOG-06** (P1) Search by word and by tag, with no result, and with `.*(` → correct, no crash.
- [ ] **BLOG-07** (P0) Like and unlike, then reload → the count is right and never below 0. A guest is asked to log in.
- [ ] **BLOG-08** (P0) Add, edit and delete your comment → the count follows. No edit button on other people's comments.
- [ ] **BLOG-09** (P1) Empty comment → rejected. 500 characters → accepted. More than 10 comments → paging works, oldest first.

### Itineraries

- [ ] **TRIP-01** (P0) Create a trip with title, country and start date → private by default.
- [ ] **TRIP-02** (P1) No title, no country, no date → a message for each field.
- [ ] **TRIP-03** (P0) Add days Cairo, Cairo, Luxor → Day 1 to 3 with the right dates, grouped as Cairo (2) and Luxor (1).
- [ ] **TRIP-04** (P0) Insert a day at position 2, move days, delete day 1 → numbers and dates update, and activities stay with their own day.
- [ ] **TRIP-05** (P1) Change the start date → every day moves. A 61st day → not allowed.
- [ ] **TRIP-06** (P1) Activities with and without a cost → saved. A negative cost → rejected.
- [ ] **TRIP-07** (P0) Food 10, accommodation 20, activity 5, transport between cities 15, all in USD → total 50, with correct totals per day, city and category.
- [ ] **TRIP-08** (P1) Add an amount in EGP, then change your profile currency → totals are converted. Without exchange rates, the amount is listed as not converted, not silently lost.
- [ ] **TRIP-09** (P1) Search hotels and flights from the trip → city and dates come from the days.
- [ ] **TRIP-10** (P0) Make it public → guests can view it but not edit it. Make it private → guests lose it after the cache time.
- [ ] **TRIP-11** (P0) Copy someone's public trip → your own private copy with days, activities and budget, crediting the author. Editing it does not change the original.
- [ ] **TRIP-12** (P1) Public search by word, country, city and number of days → correct.
- [ ] **TRIP-13** (P1) Edit the same trip in two tabs at once → no day is lost, or you are asked to reload.
- [ ] **TRIP-14** (P1) Delete a trip → gone from Itineraries and, after the cache time, from the public list.

## Part 11. Profile and admin control

### Profile

- [ ] **PROF-01** (P0) Change name, phone and currency → saved, and the header shows the new name.
- [ ] **PROF-02** (P1) Blank name, phone `abc` or 6 digits → rejected. Empty phone → removed.
- [ ] **PROF-03** (P0) **[API]** `PATCH /users/me` with `email` or `role` → 400.
- [ ] **PROF-04** (P0) Deactivate with a wrong password → error, still logged in.
- [ ] **PROF-05** (P0) Deactivate with an upcoming paid booking, or an active unpaid hold → refused with the reason.
- [ ] **PROF-06** (P0) Deactivate with no bookings in progress → logged out and cannot log in. Their old reviews show "Deleted user".

### Accounts and providers

- [ ] **ADM-11** (P0) Suspend a traveler who is logged in → their next action fails and login says suspended. Reactivate → works again.
- [ ] **ADM-12** (P0) An admin row has no Suspend button. **[API]** Suspend an admin → 403.
- [ ] **ADM-13** (P0) Reset a traveler's password → the temporary one is shown once, the old one fails, and a change is forced at login.
- [ ] **ADM-14** (P0) Deactivate the hotel → gone from search, its page and new bookings. Confirmed bookings stay valid. Reactivate → back.
- [ ] **ADM-15** (P0) The same for the airline.
- [ ] **ADM-16** (P1) Bookings page → names are right. Type, status, user and date filters work alone and together. From after To → error.

### Reports and hiding

- [ ] **MOD-01** (P0) A traveler reports a post, a comment, a review and a public trip → four pending reports.
- [ ] **MOD-02** (P1) Empty reason → rejected. Reporting the same thing twice → one report only.
- [ ] **MOD-03** (P0) Dismiss one → the content stays. Hide one → the public cannot see it after the cache time, and the author is notified.
- [ ] **MOD-04** (P0) Delete a reported post → the post and its comments are gone and the author is notified.
- [ ] **MOD-05** (P0) As admin, use the direct **Hide** button on a post, a comment, a review and a trip → hidden after the cache time. Other roles never see the button.
- [ ] **MOD-06** (P1) Review the same report in two tabs → the second says it was already reviewed.
- [ ] **MOD-07** (P1) **[API]** The author lists comments or reviews that include their own hidden one → they still get it, others do not.
- [ ] **LOG-01** (P0) Audit logs → the actions from ADM-06, ADM-11, ADM-13 to ADM-15 and MOD-03 to MOD-05 are there, with the right admin and time.
- [ ] **LOG-02** (P1) Filter by action, target and dates → correct. No password appears anywhere.

## Part 12. Permissions

For every "No", check that the page is blocked **and** that the API refuses: 401 for a guest, 403 for the wrong role.

| Area | Guest | Traveler | Hotel mod. | Flight mod. | Admin |
|---|---|---|---|---|---|
| Search, blog, public trips | Yes | Yes | Yes | Yes | Yes |
| Book hotels or flights, reviews, own trips | No | Yes | No | No | No |
| Write posts, comment, like, report | No | Yes | Yes | Yes | Yes |
| `/moderator/hotel` | No | No | Own hotel | No | No |
| `/moderator/airline` | No | No | No | Own airline | No |
| `/admin` | No | No | No | No | Yes |

- [ ] **PERM-01** (P0) Walk the table as a guest.
- [ ] **PERM-02** (P0) As a traveler.
- [ ] **PERM-03** (P0) As a hotel moderator.
- [ ] **PERM-04** (P0) As a flight moderator.
- [ ] **PERM-05** (P0) As an admin.
- [ ] **PERM-06** (P0) Traveler B opens A's hotel booking, flight booking, checkout, refund and e-ticket by URL → refused or not found, and none of A's data is visible.
- [ ] **PERM-07** (P0) **[API]** B cancels A's booking, or edits A's post, comment, review or trip → refused.
- [ ] **PERM-08** (P0) **[API]** The hotel moderator edits the **second** hotel or its rooms, or reads its reservations → 403.
- [ ] **PERM-09** (P0) **[API]** The flight moderator edits a flight of the **second** airline, or exports its passengers → 403.
- [ ] **PERM-10** (P0) **[API]** An admin or the flight moderator reads a flight booking → no passport number, birth date, email or phone.

## Part 13. Mobile, errors, accessibility

Use F12 device mode at 375, 768 and 1280 px. Do not use a real phone on `http://<laptop-ip>`: the login cookies are Secure, so login will not stick there.

- [ ] **UI-01** (P0) At 375 px, register, search, book and pay for a hotel → possible without sideways scrolling.
- [ ] **UI-02** (P0) At 375 px, book a round trip → the summary bar does not cover the buttons.
- [ ] **UI-03** (P1) At 375 px, the menu opens, closes and shows the right links for each role.
- [ ] **UI-04** (P1) At 375 px, check all admin tables, hotel rooms, room status, reservations and flights → readable and usable.
- [ ] **UI-05** (P1) At 375 px, the post editor, trip editor, profile and every pop-up → fit, and can be closed.
- [ ] **UI-06** (P1) Repeat the home, search and booking pages at 768 and 1280 px.
- [ ] **UI-07** (P0) Stop the backend and open each main page → friendly error with a way to retry, no white page.
- [ ] **UI-08** (P1) A wrong URL, `/hotels/123` and `/blog/123` → not-found page.
- [ ] **UI-09** (P1) Set the network to Slow 3G → loading states show, and buttons cannot be pressed twice.
- [ ] **UI-10** (P1) Empty lists (no bookings, trips, posts, reports) → helpful text, not a blank area.
- [ ] **UI-11** (P1) Keyboard only: register, search, open a pop-up and close it with Esc → works, and the focus is visible.
- [ ] **UI-12** (P2) Repeat PAY-01 in a second browser such as Firefox or Edge.

---

## Likely bugs, found by reading the code

Not confirmed by running the app yet.

1. **Emptying a review comment does not remove it** (REV-05). `frontend/src/components/hotels/ReviewSection.tsx` leaves `comment` out when it is empty, and `backend/src/reviews/reviews.service.ts` only changes the fields it receives.
2. **A round trip with no dates searches one way** without telling the user (FSRCH-08). The check is missing in `frontend/src/components/flights/FlightSearchForm.tsx`.

## Corrections to the older guide

- Passwords need a letter and a digit. An upper-case letter is not required.
- The admin types the moderator's temporary password. Only a **password reset** generates one.
- A room has no quantity. Three double rooms are three rooms.
- A room cannot be booked until its nights are opened (HMOD-10).
- Now built, so no longer "known gaps": the profile page, a round trip as one booking, and the admin's direct Hide button.
- Listed there as not built, so do not report as bugs: trip PDF export, adding bookings into a trip, hotel replies to reviews, changing a flight booking, forgotten password by email.

## Who tests what (10 people)

Nobody should test a part they built. The numbers are slots; put names next to them.

| Tester | Parts |
|---|---|
| 1 | 0 and 1, then helps with 8 |
| 2 | 2 |
| 3 | 3, and the admin half of 11 |
| 4 | 4 |
| 5 | 5 |
| 6 | 6 |
| 7 | 7 |
| 8 | 8 and 9 |
| 9 | 10, and Profile in 11 |
| 10 | 12 and 13 |

Parts 0, 3, 4 and 5 go first, up to the point where a room and two flights can be booked.

## Done when

- [ ] Every P0 is ticked.
- [ ] Every failed P1 has a bug with an owner.
- [ ] `npm test`, both lints and both builds pass again after the last fix.
- [ ] Each fixed bug has a unit test where the code allows it, so it cannot come back.
