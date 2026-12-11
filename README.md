# Travel Planning and Booking Platform

Backend for the Software Project I semester project (Milestone 1): a NestJS REST API with MongoDB Atlas, documented with Swagger.

## Prerequisites
- Node.js 20 or newer and npm
- A MongoDB Atlas database (connection string from the team leader)

## Setup
```bash
git clone <repo-ssh-url>
cd travel-platform/backend
npm install
cp .env.example .env
```
Open `.env` and fill in the values. At minimum set `MONGODB_URI` (include the database name, for example `.../travel_platform?...`). Never commit `.env`.

## Run
```bash
npm run start:dev
```
- API: http://localhost:3000/api
- Swagger docs: http://localhost:3000/api/docs

## Branches and commits
- `main`: stable. `develop`: integration branch.
- Work on `feature/<REQ-ID>-<short-description>` branches created from `develop` and merge through pull requests into `develop`.
- Commit messages follow Conventional Commits, for example `feat(flights): add round-trip search`.

## Conventions
- Relative imports end in `.js` (for example `./auth/auth.module.js`).
- Roles: `user`, `admin`, `airline_moderator`, `hotel_moderator`.
- Every error response uses `{ statusCode, error, message, path, timestamp }`.
- List endpoints accept `page`, `limit`, `sort`, `order` and return `{ data, meta }`.
- Each member works inside their own feature folder and does not edit `app.module.ts`.

## Structure
- `backend/src/<feature>/`: one module per feature
- `backend/src/common/`: shared filters, DTOs, enums, utils
- `docs/`: requirements and API notes
- `AI_PROMPTS.txt`: AI usage log

## Frontend
1. Start the backend first (`cd backend && npm run start:dev`, port 3000).
2. `cd frontend && npm install && cp .env.example .env.local`
3. `npm run dev` opens http://localhost:3001. The app calls the backend through the `/api` proxy.
4. `npm run gen:types` regenerates API types from Swagger (backend must be running).

## Stripe Test Mode
- In `backend/.env`, set your Stripe **Test mode** keys from the Stripe Dashboard (`sk_test_...` for `STRIPE_SECRET_KEY` and `whsec_...` for `STRIPE_WEBHOOK_SECRET`).
- In `frontend/.env.local`, set only the Stripe **publishable** test key (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`). Never put `sk_test_...` or `whsec_...` in the frontend.
- To test webhooks locally against `POST /api/payments/webhook`, run `stripe listen --forward-to localhost:3000/api/payments/webhook` and copy the printed `whsec_...` secret into `backend/.env`.
- Use Stripe's standard test card (`4242 4242 4242 4242`, any future expiry, any 3-digit CVC) when testing checkout in Test Mode.
