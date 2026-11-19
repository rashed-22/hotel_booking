# BookNSnooze – Software Requirements Specification

Version 1.0 · 17 November 2026 · MD Rasedul Islam

## 1 Introduction

BookNSnooze is a web platform where guests search rooms from several hotels in one place and compare prices for the same location and dates. This specification defines what version 1.0 must do, so the team can build, test and demo it within a 10-credit (about 270 hours per person) Capstone project at Centria University of Applied Sciences.

### 1.1 Purpose

This document is the single agreed reference for scope. Developers use it to implement features, the tester uses it to write test cases, and the supervisor uses it to judge whether the delivered system meets the plan.

### 1.2 Scope

Version 1.0 covers user accounts, hotel and room listing, search with cross-hotel price comparison, booking and cancellation, and an admin panel for managing hotels, rooms and bookings. Reviews and preference-based recommendations are optional. Real payments, external booking-site integration and mobile apps are out of scope (Section 7).

### 1.3 Definitions

| Term         | Meaning                                                                            |
| ------------ | ---------------------------------------------------------------------------------- |
| Guest        | A visitor who is not logged in                                                     |
| User         | A registered, logged-in customer                                                   |
| Admin        | A staff account that manages hotels, rooms and bookings                            |
| Stay         | The period from check-in date to check-out date; nights = check-out minus check-in |
| Availability | A room is available for a stay if no confirmed booking overlaps those dates        |
| MVP          | Minimum viable product: the features that must work at the final demo              |
| JWT          | JSON Web Token, used to identify a logged-in user                                  |

### 1.4 Conventions

Each requirement has an ID (for example FR-BOOK-03) and a priority using MoSCoW:

- **Must**: required for the MVP and the final demo
- **Should**: important, built after all Must items work
- **Could**: built only if time remains; dropped first

### 1.5 References

- BookNSnooze project plan, September 2026 (team document)
- ISO/IEC/IEEE 29148:2018, requirements engineering (structure of this document)
- OWASP Top 10, web application security risks

## 2 Overall description

BookNSnooze is a single Next.js application: browser pages and REST API routes live in one codebase, backed by a MongoDB Atlas database and deployed on Vercel.

### 2.1 Product perspective

The system is new and self-contained. It does not connect to Booking.com, Agoda or any other external booking system; hotels are added to the platform by an admin.

Architecture:

```
Browser (Guest / User / Admin, React + Tailwind UI)
   |  HTTPS
   v
Next.js app on Vercel
   ├── Pages (app/)            search, hotel, booking, account, admin
   │      |  fetch /api
   │      v
   ├── Auth middleware         checks JWT cookie and user role
   │      |  if allowed
   │      v
   └── API routes (app/api/)   auth, hotels, rooms, bookings, admin
          |  Mongoose queries
          v
MongoDB Atlas (5 collections)
```

Every API call passes the auth middleware before it reaches the database, so role checks live in one place.

### 2.2 User classes

| User class | Description                                 | Main goals                                     |
| ---------- | ------------------------------------------- | ---------------------------------------------- |
| Guest      | Anyone visiting the site without logging in | Browse hotels, search and compare room prices  |
| User       | Registered customer                         | Book rooms, manage own bookings, write reviews |
| Admin      | Team member or hotel staff with admin role  | Manage hotels, rooms and all bookings          |

### 2.3 Operating environment

- Client: latest two versions of Chrome, Firefox, Edge and Safari, desktop and mobile
- Screen widths from 360 px (phone) to 1920 px (desktop)
- Server: Next.js (App Router) on Node.js, hosted on Vercel
- Database: MongoDB Atlas (cloud), accessed through Mongoose

### 2.4 Design and implementation constraints

- **C-01** The whole system is written in JavaScript (Next.js, React, Node.js); no separate backend server.
- **C-02** Styling uses Tailwind CSS.
- **C-03** Authentication is built in-house with JWT in an HttpOnly cookie and bcrypt password hashing.
- **C-04** Source code and tasks are managed in the GitHub repository and GitHub Projects board.
- **C-05** Only free tiers of Vercel and MongoDB Atlas are used.
- **C-06** Workload is limited to about 270 hours per team member (10 credits).

### 2.5 Assumptions and dependencies

- **A-01** Hotel and room data is entered manually by admins; seed data is used for the demo.
- **A-02** Payment is simulated: a booking is confirmed without real money.
- **A-03** All prices are in euros (EUR) and include tax; one price per room per night.
- **A-04** All dates are handled in Finnish time (Europe/Helsinki).
- **A-05** Room images are stored as URLs (for example from a free image host), not uploaded files.

## 3 Functional requirements

The system has 37 functional requirements in seven modules: 28 Must, 4 Should, 5 Could. Each row's acceptance criterion is what the tester checks.

### 3.1 Authentication and accounts (AUTH)

| ID         | Requirement                                                                               | Priority | Acceptance criterion                                                          |
| ---------- | ----------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| FR-AUTH-01 | A guest can register with name, email and password.                                       | Must     | Account is created; duplicate email is rejected with a clear message.         |
| FR-AUTH-02 | Passwords must be at least 8 characters and contain a letter and a digit.                 | Must     | Weak password is rejected before saving.                                      |
| FR-AUTH-03 | A registered user can log in with email and password.                                     | Must     | Correct login sets an HttpOnly JWT cookie; wrong login shows a generic error. |
| FR-AUTH-04 | A logged-in user can log out.                                                             | Must     | Cookie is cleared; protected pages redirect to login.                         |
| FR-AUTH-05 | The session expires after 24 hours.                                                       | Must     | Expired token is refused with HTTP 401.                                       |
| FR-AUTH-06 | Every account has a role: user or admin. New accounts are always user.                    | Must     | Admin role can only be set in the database or by another admin.               |
| FR-AUTH-07 | A user can view and edit their name and saved preferences (budget range, preferred city). | Should   | Changes are saved and shown on next visit.                                    |

### 3.2 Hotels and rooms (HOTEL)

| ID          | Requirement                                                                                 | Priority | Acceptance criterion               |
| ----------- | ------------------------------------------------------------------------------------------- | -------- | ---------------------------------- |
| FR-HOTEL-01 | Anyone can view a list of hotels with name, city, main image and lowest room price.         | Must     | List shows all active hotels.      |
| FR-HOTEL-02 | Anyone can open a hotel page showing description, address, amenities, images and its rooms. | Must     | All saved fields are visible.      |
| FR-HOTEL-03 | Each room shows type, capacity, price per night, images and amenities.                      | Must     | Values match the database.         |
| FR-HOTEL-04 | The hotel page shows the average rating and number of reviews.                              | Could    | Average is rounded to one decimal. |

### 3.3 Search and price comparison (SEARCH)

| ID           | Requirement                                                                                 | Priority | Acceptance criterion                                                                           |
| ------------ | ------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------- |
| FR-SEARCH-01 | Anyone can search by city, check-in date, check-out date and number of guests.              | Must     | All four fields are required; check-out must be after check-in; dates in the past are refused. |
| FR-SEARCH-02 | Results list only rooms that are available for the whole stay and fit the number of guests. | Must     | A room with an overlapping booking never appears.                                              |
| FR-SEARCH-03 | Results from all hotels are shown in one list, sorted by price per night, lowest first.     | Must     | Rooms from different hotels are mixed in price order.                                          |
| FR-SEARCH-04 | Each result shows hotel name, room type, price per night and total price for the stay.      | Must     | Total = price per night × nights.                                                              |
| FR-SEARCH-05 | Results can be filtered by price range and room type.                                       | Must     | Filters narrow the list without a new search.                                                  |
| FR-SEARCH-06 | Results can be re-sorted by price high to low and by rating.                                | Should   | Order changes instantly.                                                                       |
| FR-SEARCH-07 | Results are paginated, 10 per page.                                                         | Should   | Page controls appear when there are more than 10 results.                                      |

### 3.4 Booking (BOOK)

| ID         | Requirement                                                                                     | Priority | Acceptance criterion                                                           |
| ---------- | ----------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------ |
| FR-BOOK-01 | Only a logged-in user can book; a guest who clicks Book is sent to login and then returned.     | Must     | Search parameters are kept after login.                                        |
| FR-BOOK-02 | Before confirming, the user sees a summary: hotel, room, dates, nights, guests and total price. | Must     | Summary values match the search.                                               |
| FR-BOOK-03 | The server checks availability again when the booking is submitted.                             | Must     | If another booking took the room, the user gets an error and nothing is saved. |
| FR-BOOK-04 | A confirmed booking is saved with status confirmed and a booking reference.                     | Must     | Reference is unique and shown to the user.                                     |
| FR-BOOK-05 | The server calculates the total price; the price sent by the browser is ignored.                | Must     | Changing the price in the request does not change the saved total.             |
| FR-BOOK-06 | A user can see a list of their own bookings, split into upcoming and past.                      | Must     | Only the user's own bookings are shown.                                        |
| FR-BOOK-07 | A user can cancel an upcoming booking until the day before check-in.                            | Must     | Status becomes cancelled and the room is available again for those dates.      |
| FR-BOOK-08 | A user can never see or change another user's booking.                                          | Must     | Request with another user's booking ID returns HTTP 403 or 404.                |

### 3.5 Admin panel (ADMIN)

| ID          | Requirement                                                                                 | Priority | Acceptance criterion                                              |
| ----------- | ------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- |
| FR-ADMIN-01 | Only admins can open the admin panel and admin API routes.                                  | Must     | A user account gets HTTP 403.                                     |
| FR-ADMIN-02 | An admin can create, edit and deactivate hotels.                                            | Must     | Deactivated hotels disappear from search but keep their bookings. |
| FR-ADMIN-03 | An admin can create, edit and deactivate rooms of a hotel.                                  | Must     | Changes appear in search immediately.                             |
| FR-ADMIN-04 | An admin can list all bookings and filter by hotel, status and date.                        | Must     | Filters return correct rows.                                      |
| FR-ADMIN-05 | An admin can cancel any booking.                                                            | Must     | Status becomes cancelled.                                         |
| FR-ADMIN-06 | The admin dashboard shows counts: hotels, rooms, upcoming bookings and bookings this month. | Should   | Counts match the database.                                        |
| FR-ADMIN-07 | Admin forms validate input (required fields, price above 0, capacity 1–10).                 | Must     | Invalid data is refused with field-level messages.                |

### 3.6 Reviews (REVIEW)

| ID           | Requirement                                                                      | Priority | Acceptance criterion                                    |
| ------------ | -------------------------------------------------------------------------------- | -------- | ------------------------------------------------------- |
| FR-REVIEW-01 | A user can review a hotel only after a completed (past) stay there.              | Could    | Review button appears only for past confirmed bookings. |
| FR-REVIEW-02 | A review has a rating from 1 to 5 and an optional comment up to 1000 characters. | Could    | Out-of-range values are refused.                        |
| FR-REVIEW-03 | An admin can delete an inappropriate review.                                     | Could    | Deleted review no longer counts in the average.         |

### 3.7 Recommendations (REC)

| ID        | Requirement                                                                                                                   | Priority | Acceptance criterion                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------ |
| FR-REC-01 | A logged-in user with saved preferences sees up to 5 recommended hotels on the home page, matching preferred city and budget. | Could    | Every shown hotel has a room inside the budget in that city. |

### 3.8 Main user flow

1. Guest searches by city, dates and guests.
2. System shows available rooms from all hotels, cheapest first.
3. Guest filters and opens a hotel page.
4. Guest clicks Book, logs in or registers.
5. User checks the summary and confirms.
6. System re-checks availability, saves the booking and shows the reference.
7. User later views or cancels it from My bookings.

## 4 Data requirements

Data is stored in five MongoDB collections; Hotel, Room, User and Booking are needed for the MVP, Review only if FR-REVIEW is built.

### 4.1 Collections

| Collection | Key fields                                                                                                                                       | Relations                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| User       | name, email (unique), passwordHash, role (user/admin), preferences {minBudget, maxBudget, city}, createdAt                                       | Has many Bookings, Reviews          |
| Hotel      | name, city, address, description, amenities[], images[], isActive, averageRating, reviewCount                                                    | Has many Rooms, Reviews             |
| Room       | hotelId, type (single/double/family/suite), capacity, pricePerNight (EUR), amenities[], images[], isActive                                       | Belongs to Hotel; has many Bookings |
| Booking    | reference (unique), userId, roomId, hotelId, checkIn, checkOut, guests, nights, totalPrice, status (confirmed/cancelled), createdAt, cancelledAt | Belongs to User and Room            |
| Review     | userId, hotelId, bookingId (unique), rating 1–5, comment, createdAt                                                                              | Belongs to User and Hotel           |

### 4.2 Business rules

- **BR-01** Two bookings for the same room overlap if new.checkIn < existing.checkOut and new.checkOut > existing.checkIn. Only confirmed bookings block a room.
- **BR-02** Check-out on the same day as another guest's check-in is allowed (no overlap).
- **BR-03** Maximum stay is 30 nights; bookings can be made up to 12 months ahead.
- **BR-04** totalPrice = pricePerNight × nights, stored at booking time; later price changes do not change existing bookings.
- **BR-05** Hotels and rooms are never hard-deleted while they have bookings; they are deactivated.
- **BR-06** One review per booking.

### 4.3 Indexes

- User.email (unique)
- Booking.reference (unique)
- Booking (roomId, checkIn, checkOut) for availability checks
- Room (hotelId), Hotel (city) for search

## 5 External interface requirements

The system exposes 11 pages and a JSON REST API under /api; every API response uses one error format.

### 5.1 User interface pages

| Route                                   | Page                                                  | Access   |
| --------------------------------------- | ----------------------------------------------------- | -------- |
| /                                       | Home with search form (and recommendations, if built) | Everyone |
| /search                                 | Search results with filters and sorting               | Everyone |
| /hotels/[id]                            | Hotel details and its rooms                           | Everyone |
| /login, /register                       | Login and registration                                | Guest    |
| /booking/[roomId]                       | Booking summary and confirm                           | User     |
| /booking/success/[ref]                  | Booking confirmation with reference                   | User     |
| /account/bookings                       | My bookings (upcoming and past)                       | User     |
| /account/profile                        | Profile and preferences                               | User     |
| /admin                                  | Dashboard with counts                                 | Admin    |
| /admin/hotels, /admin/hotels/[id]/rooms | Manage hotels and rooms                               | Admin    |
| /admin/bookings                         | All bookings with filters                             | Admin    |

### 5.2 REST API

| Method           | Endpoint                                                                        | Purpose                        | Access          |
| ---------------- | ------------------------------------------------------------------------------- | ------------------------------ | --------------- |
| POST             | /api/auth/register                                                              | Create account                 | Everyone        |
| POST             | /api/auth/login                                                                 | Log in, set cookie             | Everyone        |
| POST             | /api/auth/logout                                                                | Clear cookie                   | User            |
| GET              | /api/auth/me                                                                    | Current user                   | User            |
| GET              | /api/hotels                                                                     | List hotels                    | Everyone        |
| GET              | /api/hotels/:id                                                                 | Hotel with rooms               | Everyone        |
| GET              | /api/rooms/search?city&checkIn&checkOut&guests&minPrice&maxPrice&type&sort&page | Available rooms across hotels  | Everyone        |
| POST             | /api/bookings                                                                   | Create booking                 | User            |
| GET              | /api/bookings/me                                                                | Own bookings                   | User            |
| PATCH            | /api/bookings/:id/cancel                                                        | Cancel own booking             | User            |
| POST, PUT, PATCH | /api/admin/hotels, /api/admin/hotels/:id                                        | Create, edit, deactivate hotel | Admin           |
| POST, PUT, PATCH | /api/admin/rooms, /api/admin/rooms/:id                                          | Create, edit, deactivate room  | Admin           |
| GET              | /api/admin/bookings                                                             | All bookings with filters      | Admin           |
| PATCH            | /api/admin/bookings/:id/cancel                                                  | Cancel any booking             | Admin           |
| GET              | /api/admin/stats                                                                | Dashboard counts               | Admin           |
| POST             | /api/reviews, GET /api/hotels/:id/reviews                                       | Add and list reviews (Could)   | User / Everyone |

### 5.3 API conventions

- Requests and responses are JSON; dates use ISO 8601 (YYYY-MM-DD).
- Status codes: 200/201 success, 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 room no longer available, 500 server error.
- Error body: `{ "error": { "code": "ROOM_UNAVAILABLE", "message": "..." } }`.
- All input is validated on the server, even if the page already checked it.

## 6 Non-functional requirements

Each quality requirement below has a measurable target so it can be tested before the final demo.

| ID          | Category        | Requirement                                                                                                            | How it is verified                         |
| ----------- | --------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| NFR-SEC-01  | Security        | Passwords are hashed with bcrypt (cost 10 or more); plain passwords are never stored or logged.                        | Inspect database and logs                  |
| NFR-SEC-02  | Security        | JWT is stored in an HttpOnly, Secure, SameSite=Lax cookie; the secret is kept in environment variables, not in GitHub. | Code review, browser dev tools             |
| NFR-SEC-03  | Security        | Every protected API route checks login and role on the server.                                                         | Call admin routes as a user and expect 403 |
| NFR-SEC-04  | Security        | All input is validated and sanitized to prevent NoSQL injection and XSS.                                               | Manual tests with malicious input          |
| NFR-SEC-05  | Security        | Login is limited to 5 failed attempts per 15 minutes per IP.                                                           | Manual test                                |
| NFR-PERF-01 | Performance     | Search returns results in under 2 seconds with 20 hotels and 200 rooms in the database.                                | Timed test on the deployed site            |
| NFR-PERF-02 | Performance     | Pages load in under 3 seconds on a normal 4G connection.                                                               | Lighthouse report                          |
| NFR-REL-01  | Reliability     | Two users booking the same room for the same dates never both succeed.                                                 | Concurrency test with two browsers         |
| NFR-REL-02  | Reliability     | Errors show a friendly message; the app never shows a raw stack trace.                                                 | Manual test                                |
| NFR-USE-01  | Usability       | The layout works on screens from 360 px to 1920 px wide.                                                               | Test on phone and desktop                  |
| NFR-USE-02  | Usability       | A first-time user can find and book a room in under 3 minutes without help.                                            | Hallway test with 3 people                 |
| NFR-USE-03  | Accessibility   | Forms have labels, images have alt text, colour contrast meets WCAG 2.1 AA.                                            | Lighthouse accessibility score 90 or more  |
| NFR-MAIN-01 | Maintainability | Code follows one ESLint and Prettier setup; all changes go through pull requests reviewed by another member.           | GitHub history                             |
| NFR-MAIN-02 | Maintainability | Booking and availability logic has automated unit tests.                                                               | Test run passes                            |
| NFR-DEP-01  | Deployment      | The main branch is deployed to Vercel automatically and is reachable by a public URL.                                  | Open the URL                               |
| NFR-LEG-01  | Privacy         | Only data needed for booking is collected; a user can ask for their account to be deleted (GDPR).                      | Admin can delete a user without bookings   |

## 7 Scope boundaries and release plan

The MVP is every Must requirement; it has to work on the deployed site before the presentation on 30 November 2026.

### 7.1 Out of scope for version 1.0

- Real online payment (Stripe, PayPal or card handling)
- Fetching prices from Booking.com, Agoda or other external sites
- Email or SMS notifications
- Hotel owner self-registration (admins add hotels)
- Multiple currencies and languages
- Native mobile apps

### 7.2 Release order

| Release           | Contents                                                                                                   | Requirements                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------- |
| R1 – MVP          | Accounts, hotel and room listing, search with price comparison, booking and cancellation, admin management | All Must                        |
| R2 – Improvements | Profile and preferences, extra sorting, pagination, admin dashboard counts                                 | All Should                      |
| R3 – Extras       | Reviews, ratings, recommendations                                                                          | All Could, only if time remains |

### 7.3 Traceability to project plan

| Feature in project plan (Section 5.1)      | Requirements                        |
| ------------------------------------------ | ----------------------------------- |
| Search and browse hotels and rooms         | FR-HOTEL-01 to 03, FR-SEARCH-01, 02 |
| Compare prices across hotels               | FR-SEARCH-03, 04                    |
| Filter by price, location, date, room type | FR-SEARCH-01, 05                    |
| Create and cancel bookings                 | FR-BOOK-01 to 08                    |
| Ratings and reviews                        | FR-HOTEL-04, FR-REVIEW-01 to 03     |
| Recommendations by budget and location     | FR-AUTH-07, FR-REC-01               |
| Admin panel                                | FR-ADMIN-01 to 07                   |

### 7.4 Open questions

- Does the supervisor require automated tests beyond booking logic?
- Should hotel staff (not only the team) get admin accounts for the demo?
- Is a cancellation deadline of one day before check-in acceptable, or should cancellation be free until check-in?
