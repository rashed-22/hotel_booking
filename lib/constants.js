/*
 * Every shared constant and limit lives here, once. This file has no imports,
 * so it works everywhere: pages, API routes, browser code, Mongoose models,
 * next.config.mjs and plain Node scripts (scripts/seed.js).
 */

// ---- Domain values (SRS section 4.1) --------------------------------------
export const ROOM_TYPES = ["single", "double", "family", "suite"];
export const BOOKING_STATUSES = ["confirmed", "cancelled"];
export const USER_ROLES = ["user", "admin"];

// ---- Search result order (FR-SEARCH-06) -------------------------------------
// Sorting by rating is added here once hotels have reviews (FR-REVIEW, Could).
export const SEARCH_SORTS = ["price-asc", "price-desc"];
export const DEFAULT_SEARCH_SORT = "price-asc";

// ---- Booking rules (SRS 4.2) ----------------------------------------------
export const MAX_STAY_NIGHTS = 30; // BR-03
export const MAX_ADVANCE_BOOKING_MONTHS = 12; // BR-03

// ---- Booking references (FR-BOOK-04), e.g. "BNS-7K4Q2M" --------------------
export const BOOKING_REFERENCE_PREFIX = "BNS-";
export const BOOKING_REFERENCE_LENGTH = 6;
// Digits and capitals without the look-alikes 0/O and 1/I/L, so a reference
// can be read out over the phone without mistakes (31 characters).
export const BOOKING_REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
// A new reference is drawn if one is ever taken (unique index on Booking.reference).
export const MAX_REFERENCE_ATTEMPTS = 3;

// ---- Rooms (FR-ADMIN-07) --------------------------------------------------
export const MIN_ROOM_CAPACITY = 1;
export const MAX_ROOM_CAPACITY = 10;
export const MAX_PRICE_PER_NIGHT_EUR = 10000;
export const MAX_GUESTS = MAX_ROOM_CAPACITY;

// ---- Text and list limits --------------------------------------------------
export const MAX_NAME_LENGTH = 100; // person name
export const MAX_EMAIL_LENGTH = 254;
export const MAX_HOTEL_NAME_LENGTH = 150;
export const MAX_CITY_LENGTH = 100;
export const MAX_ADDRESS_LENGTH = 300;
export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_AMENITIES = 30;
export const MAX_AMENITY_LENGTH = 50;
export const MAX_IMAGES = 10;
export const MAX_IMAGE_URL_LENGTH = 2000;
export const MAX_REVIEW_COMMENT_LENGTH = 1000;

// ---- Passwords and sessions (FR-AUTH-02, FR-AUTH-05, NFR-SEC-01) ----------
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores everything after 72 bytes
// Cost 12 hashes in well under a second; each +1 doubles the attacker's work.
export const BCRYPT_COST = 12;
export const SESSION_SECONDS = 24 * 60 * 60;
export const AUTH_COOKIE = "bns_token";

// ---- Login rate limit (NFR-SEC-05): 5 failures per 15 minutes per IP -------
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

// ---- List sizes ------------------------------------------------------------
export const MAX_PUBLIC_HOTELS = 100; // GET /api/hotels
export const MAX_ADMIN_HOTELS = 200; // admin hotel table
export const MAX_ROOMS_PER_HOTEL = 100;
export const ADMIN_BOOKINGS_PAGE_SIZE = 20;
export const MAX_UPCOMING_BOOKINGS = 100; // GET /api/bookings/me
export const MAX_PAST_BOOKINGS = 50; // GET /api/bookings/me, newest first
export const FEATURED_HOTELS_COUNT = 3; // home page
export const SEARCH_PAGE_SIZE = 10; // /search page and GET /api/rooms/search (FR-SEARCH-07)
// The /search page filters in the browser (FR-SEARCH-05), so it gets the whole
// list at once; this caps it (NFR-PERF-01 plans for 200 rooms in total).
export const MAX_SEARCH_RESULTS = 200;

// ---- Images ----------------------------------------------------------------
// Hosts that next/image may optimise (see next.config.mjs and components/Img.js).
// Admins can still paste URLs from other hosts (A-05); those use a plain <img>.
export const OPTIMIZED_IMAGE_HOSTS = ["images.unsplash.com"];

// Marketing photos (free Unsplash images) for the home page hero and the login panel.
export const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=2000&q=80&auto=format&fit=crop";
export const AUTH_IMAGE_URL =
  "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200&q=80&auto=format&fit=crop";
