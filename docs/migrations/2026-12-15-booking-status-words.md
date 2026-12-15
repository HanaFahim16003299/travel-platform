# GEN-11 / PAY-01: booking status words and payment failureReason

Run once on any database that already holds bookings or payments. New databases need nothing:
the seeds write no bookings or payments.

## 1. Flight booking status words (GEN-11)

Flights now store the same words as hotels (the requirement's lifecycle):
`Draft`, `Pending Payment`, `Confirmed`, `Completed`, `Expired`, `Cancelled`.
Old flight bookings hold `DRAFT`, `PENDING_PAYMENT`, `CONFIRMED`, `COMPLETED`, `EXPIRED`, `CANCELLED`.
Hotel bookings are not changed.

```js
// mongosh, on the backend database
const words = {
  DRAFT: 'Draft',
  PENDING_PAYMENT: 'Pending Payment',
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
};
for (const [from, to] of Object.entries(words)) {
  db.flightbookings.updateMany({ status: from }, { $set: { status: to } });
}
db.flightbookings.distinct('status'); // only the new words should be listed
```

Stop the backend (or run it in a quiet moment) while this runs: the hold-expiry and
completion schedulers filter on the status words.

## 2. Payment failureReason (PAY-01)

The requirement stores only the Stripe payment ID, amount, currency and status of a payment,
so `failureReason` is no longer written. The field is simply ignored on old documents;
removing it is optional:

```js
db.payments.updateMany({ failureReason: { $exists: true } }, { $unset: { failureReason: '' } });
```
