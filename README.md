# BookNSnooze

BookNSnooze is a hotel booking website where guests search rooms from several hotels in one place and compare prices for the same city and dates. It is a Capstone project at Centria University of Applied Sciences (final presentation: 30 November 2026). The full requirements are in [docs/SRS.md](docs/SRS.md); every feature in the code refers to a requirement ID from that document (for example FR-BOOK-03).

**Live demo: [https://booknsnooze.vercel.app](https://booknsnooze.vercel.app)**

**Try it:** guests can browse hotels and search rooms without an account. Booking needs a registered user, so register on the site first.

## Features

**Guests**

- Browse all active hotels and open a hotel page with description, address, amenities, an image gallery and its rooms (FR-HOTEL-01..03)
- Search by city, check-in, check-out and number of guests with a date-range picker; results from all hotels are shown in one list, cheapest first, with price per night and total price (FR-SEARCH-01..04)
- Filter results by price range and room type without a new search (FR-SEARCH-05)
- Sort results by price, low to high or high to low (FR-SEARCH-06), 10 results per page (FR-SEARCH-07); filters, order and page are kept in the URL and survive a refresh

**Registered users**

- Register and log in with email and password; the session lasts 24 hours (FR-AUTH-01..05)
- Book a room after checking a summary (hotel, room, dates, nights, guests, total price); a guest who clicks Book is sent to login and then returned with the search kept (FR-BOOK-01..05)
- See own bookings split into upcoming and past, and cancel an upcoming booking until the day before check-in (FR-BOOK-06, FR-BOOK-07)
- Edit the name and saved preferences (budget per night, preferred city) on the profile page (FR-AUTH-07)

**Admins**

- Create, edit and deactivate hotels and rooms, with field-level validation (FR-ADMIN-02, 03, 07)
- List all bookings with filters for hotel, status and date, and cancel any booking (FR-ADMIN-04, 05)
- Dashboard with live counts: hotels, rooms, upcoming bookings and bookings made this month (FR-ADMIN-06)

**Quality**

- Responsive from 360 px to 1920 px, keyboard accessible, `prefers-reduced-motion` respected
- Friendly 404 and error pages; the app never shows a stack trace

All **Must** and **Should** requirements of the SRS are built. Reviews, ratings (and sorting by rating) and recommendations are Could items.

## Tech stack

| Part            | Choice                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------- |
| Framework       | Next.js (App Router), JavaScript only                                                           |
| UI              | React and Tailwind CSS (no extra UI library)                                                    |
| Database        | MongoDB Atlas with Mongoose                                                                     |
| Authentication  | Own implementation: JWT in an HttpOnly cookie (`jose`) and bcrypt password hashing (`bcryptjs`) |
| Tests           | Vitest                                                                                          |
| Code quality    | ESLint and Prettier                                                                             |
| Hosting         | Vercel                                                                                          |
| Package manager | npm                                                                                             |

**Development tools:** AI coding tools were used during development.

## Setup

You need Node.js 20 or newer, npm and a MongoDB Atlas cluster (the free tier is enough; Atlas runs as a replica set, which the booking transactions need).

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the two values (see below). Never commit `.env.local`.

3. Fill the database with demo hotels, rooms and demo accounts:

   ```bash
   npm run seed
   ```

4. Start the development server and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Environment variables

Both variables are stored in `.env.local` (local) and in the Vercel project settings (production). The template is `.env.example`.

| Variable      | Meaning                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `MONGODB_URI` | MongoDB Atlas connection string, including the database name                                                       |
| `JWT_SECRET`  | Long random string (at least 32 characters) used to sign login tokens. The app refuses to start with a shorter one |

`SEED_ADMIN_PASSWORD` is optional and only read by `npm run seed` (see below).

## npm scripts

| Script                                      | What it does                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                               | Development server at <http://localhost:3000>                                                                                                                                                                                                                                                                                                                                       |
| `npm run build`                             | Production build                                                                                                                                                                                                                                                                                                                                                                    |
| `npm start`                                 | Run the production build                                                                                                                                                                                                                                                                                                                                                            |
| `npm run lint`                              | ESLint; must finish with zero errors and zero warnings                                                                                                                                                                                                                                                                                                                              |
| `npm run format` / `npm run format:check`   | Format all files with Prettier / check the formatting without changing files                                                                                                                                                                                                                                                                                                        |
| `npm test`                                  | Unit tests for the booking and availability rules (no database needed)                                                                                                                                                                                                                                                                                                              |
| `npm run seed`                              | **Deletes all hotels, rooms, bookings and reviews**, then creates demo hotels, rooms and demo accounts. The demo logins are printed at the end of the run (passwords are random on every run, or set `SEED_ADMIN_PASSWORD` for a fixed admin password)                                                                                                                              |
| `npm run make-admin -- someone@example.com` | Gives an existing account the admin role. The register form can only create normal users (FR-AUTH-06), so this is how an admin is made. The person must log in again afterwards                                                                                                                                                                                                     |
| `npm run test:concurrency`                  | Double-booking demo: two users book the same room for the same dates at the same moment through the real API of a running server. Exactly one must succeed and the other must get `409 ROOM_UNAVAILABLE`. Start `npm run dev` first; pass a URL to test a deployed site (`npm run test:concurrency -- https://your-site.vercel.app`). It removes its temporary test data afterwards |

## Demo accounts

`npm run seed` creates one admin and two normal users and prints their emails and passwords at the end of the run. The passwords are not stored in this repository.

| Role  | Email                    |
| ----- | ------------------------ |
| admin | `admin@booknsnooze.test` |
| user  | `maija@booknsnooze.test` |
| user  | `jukka@booknsnooze.test` |

## Deployment

The main branch is deployed to Vercel automatically (NFR-DEP-01).

1. Import the GitHub repository in Vercel. The framework (Next.js) is detected automatically.
2. Add `MONGODB_URI` and `JWT_SECRET` under Project Settings, Environment Variables.
3. In MongoDB Atlas, under Network Access, allow connections from Vercel (the free tier needs `0.0.0.0/0`, so protect the database user with a strong password).
4. Push to main. Run `npm run seed` once from a computer whose `.env.local` points to the production database to create the demo data.

In production the login cookie gets the `Secure` flag, so the site must be opened over HTTPS (Vercel does this).

Known limitation: the login rate limit (5 failed attempts per 15 minutes per IP) is kept in the memory of each server instance. On Vercel every serverless instance has its own counter, so the limit is weaker there. A shared store such as Redis would fix this.

## Folder structure

```
app/                  pages (UI)
app/api/              API route handlers (thin: parse, validate, call lib/, respond)
app/admin/            admin pages
components/           reusable React components
lib/                  business logic and helpers, no Next.js needed for the rules
  db.js                 cached MongoDB connection
  auth.js, token.js     JWT, bcrypt, getCurrentUser, requireRole
  validators.js         server-side input validation
  availability.js       room availability / overlap query
  bookingRules.js       pure booking rules (nights, price, dates, cancellation)
  bookings.js           create, list and cancel bookings
  search.js             cross-hotel search
  constants.js          every shared limit and constant, defined once
models/               Mongoose models: User, Hotel, Room, Booking, BookingLock, Review
scripts/              seed.js, make-admin.js, concurrency-test.js
tests/                Vitest unit tests
proxy.js              sends visitors without a valid token away from account, booking and admin pages
docs/SRS.md           requirements
```

## How the main business rules work

**Availability (BR-01, BR-02).** Two bookings of the same room overlap if `new.checkIn < existing.checkOut` and `new.checkOut > existing.checkIn`. Only bookings with status `confirmed` block a room, so a cancelled booking frees the dates again. Because the comparison is strict, a guest can check in on the day another guest checks out. Dates are `YYYY-MM-DD` strings (Finnish dates), which sort correctly as text. The same rule is used by the search, by the hotel page and by the booking API (`lib/availability.js`), in one database query for all rooms, using the index on `Booking (roomId, checkIn, checkOut)`.

**Stay limits (BR-03).** At most 30 nights, and check-in at most 12 months ahead. These are checked in the browser for quick feedback and again on the server.

**Price (BR-04, FR-BOOK-05).** The server calculates `totalPrice = pricePerNight × nights` from the price in the database. A price sent by the browser is ignored. The total is stored with the booking, so later price changes do not change existing bookings.

**Booking flow (FR-BOOK-03).** The booking page shows a summary that the server has checked and priced. When the user confirms, the booking API validates the input, takes the user from the session (never from the request), and checks availability again before saving. If another booking took the room in the meantime, nothing is saved and the user gets `409 ROOM_UNAVAILABLE`.

**Double-booking prevention (NFR-REL-01).** A check followed by a save is not enough, because two requests can pass the check at the same moment. Every confirmed booking therefore owns one lock document per night of its stay (`BookingLock`: room and night). A unique index on `(roomId, night)` lets MongoDB itself refuse a second lock for the same room and night. The booking and its locks are written in one transaction: when two overlapping requests arrive together, one writes its locks and the other gets a duplicate-key error, its transaction is rolled back (so its booking is not saved either) and it answers `409`. Cancelling deletes the locks in the same transaction as the status change. `npm run test:concurrency` demonstrates this.

**Cancellation (FR-BOOK-07, FR-ADMIN-05).** A user can cancel an upcoming booking until the day before check-in. An admin can cancel any booking at any time. Hotels and rooms are never deleted while they have bookings; they are deactivated (BR-05).

**Security.** Every API route validates its input on the server and checks login and role on the server (users get 401 or 403; a user asking for another user's booking gets 404). Values from the request are only ever used as plain strings, numbers or booleans, never as query objects, which prevents NoSQL injection. Errors use one format, `{ "error": { "code": "ROOM_UNAVAILABLE", "message": "..." } }`, and never contain stack traces.
