/*
 * Input validation helpers (NFR-SEC-04).
 *
 * Every validator first checks that the value is a *string*. This blocks
 * NoSQL injection: an attacker could otherwise send JSON like
 *   { "email": { "$ne": null } }
 * and Mongoose would treat it as a query operator and match any user.
 *
 * The same rules run in the browser for quick feedback, but the server always
 * runs them again because browser checks can be bypassed. The validate*Input
 * functions return { errors, data }: `errors` maps field name -> message
 * (empty when valid) and `data` holds the cleaned values that are safe to use.
 */
import { validateStay } from "@/lib/bookingRules";
import {
  BOOKING_STATUSES,
  DEFAULT_SEARCH_SORT,
  MAX_ADDRESS_LENGTH,
  MAX_AMENITIES,
  MAX_AMENITY_LENGTH,
  MAX_CITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_GUESTS,
  MAX_HOTEL_NAME_LENGTH,
  MAX_IMAGE_URL_LENGTH,
  MAX_IMAGES,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MAX_PRICE_PER_NIGHT_EUR,
  MAX_ROOM_CAPACITY,
  MIN_PASSWORD_LENGTH,
  MIN_ROOM_CAPACITY,
  ROOM_TYPES,
  SEARCH_SORTS,
} from "@/lib/constants";
import { isValidDateString, todayInHelsinki } from "@/lib/dates";

// Simple, practical email pattern: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// ---- Small shared helpers --------------------------------------------------

/**
 * @param {object} errors a field -> message map from a validate*Input function
 * @returns {boolean} true if at least one field has an error
 */
export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

function isBlank(value) {
  return value === undefined || value === null || value === "";
}

function trimmedText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function uniqueTrimmed(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const value = item.trim();
    const key = value.toLowerCase();
    if (value && !seen.has(key)) {
      seen.add(key);
      result.push(value);
    }
  }
  return result;
}

function cleanList(value) {
  return Array.isArray(value) ? uniqueTrimmed(value.filter((item) => typeof item === "string")) : [];
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/*
 * A euro amount (price or budget): a real number up to MAX_PRICE_PER_NIGHT_EUR
 * with at most 2 decimals. typeof "number" rejects text such as "80", so the
 * browser must send numbers (see parseOptionalNumber).
 * allowZero: a budget may start at 0, a room price must be above 0.
 */
function validateEuroAmount(value, label, { allowZero }) {
  const isNumber = typeof value === "number" && Number.isFinite(value);
  if (!isNumber || (allowZero ? value < 0 : value <= 0)) {
    return `${label} must be a number ${allowZero ? "of 0 or more" : "above 0"}.`;
  }
  if (value > MAX_PRICE_PER_NIGHT_EUR) return `${label} must be at most ${MAX_PRICE_PER_NIGHT_EUR} EUR.`;
  if (Math.round(value * 100) / 100 !== value) return `${label} can have at most 2 decimals.`;
  return null;
}

function validateRequiredText(value, label, maxLength) {
  if (typeof value !== "string" || value.trim() === "") return `${label} is required.`;
  if (value.trim().length > maxLength) return `${label} must be at most ${maxLength} characters.`;
  return null;
}

/** Copy only the non-null messages of a { field: message | null } object. */
function collectErrors(checks) {
  const errors = {};
  for (const [field, message] of Object.entries(checks)) {
    if (message) errors[field] = message;
  }
  return errors;
}

// ---- Identifiers and lists --------------------------------------------------

/**
 * Check for a MongoDB ObjectId (24 hex characters). Also rejects objects such
 * as { "$ne": 1 }, so it is safe to use before a database query.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isObjectId(value) {
  return typeof value === "string" && OBJECT_ID_PATTERN.test(value);
}

/**
 * Split comma-separated text into a trimmed, de-duplicated list (admin forms).
 * @param {string} text e.g. "wifi, parking ,wifi"
 * @returns {string[]} e.g. ["wifi", "parking"]
 */
export function parseCommaList(text) {
  return uniqueTrimmed(String(text ?? "").split(","));
}

/**
 * Split text into a trimmed, de-duplicated list with one item per line.
 * @param {string} text
 * @returns {string[]}
 */
export function parseLines(text) {
  return uniqueTrimmed(String(text ?? "").split(/\r?\n/));
}

// ---- Accounts (FR-AUTH-01..03) ---------------------------------------------

/**
 * Normalise an email for lookups and storage.
 * @param {unknown} email
 * @returns {string} trimmed lower-case email, or "" if not a string
 */
export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

/**
 * @param {unknown} email
 * @returns {string|null} an error message, or null if the email is valid
 */
export function validateEmail(email) {
  if (typeof email !== "string" || email.trim() === "") return "Email is required.";
  const value = email.trim();
  if (value.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(value)) {
    return "Enter a valid email address.";
  }
  return null;
}

/**
 * FR-AUTH-02: at least 8 characters, with at least one letter and one digit.
 * @param {unknown} password
 * @returns {string|null} an error message, or null if the password is valid
 */
export function validatePassword(password) {
  if (typeof password !== "string" || password === "") return "Password is required.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  // bcrypt only uses the first 72 bytes, so longer passwords give a false
  // sense of security.
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one digit.";
  }
  return null;
}

/**
 * @param {unknown} name a person's name
 * @returns {string|null} an error message, or null if the name is valid
 */
export function validateName(name) {
  return validateRequiredText(name, "Name", MAX_NAME_LENGTH);
}

/**
 * Validate the register form (FR-AUTH-01, FR-AUTH-02).
 * @param {object} body request body
 * @returns {{errors: object, data: {name: string, email: string, password: string}}}
 */
export function validateRegisterInput(body) {
  const errors = collectErrors({
    name: validateName(body?.name),
    email: validateEmail(body?.email),
    password: validatePassword(body?.password),
  });
  return {
    errors,
    data: {
      name: trimmedText(body?.name),
      email: normalizeEmail(body?.email),
      password: typeof body?.password === "string" ? body.password : "",
    },
  };
}

/**
 * Validate the login form. Only checks that both fields are present strings;
 * the password strength rule is NOT applied here, otherwise the error message
 * would reveal information about the password rules for that account.
 * @param {object} body request body
 * @returns {{errors: object, data: {email: string, password: string}}}
 */
export function validateLoginInput(body) {
  const errors = collectErrors({
    email: trimmedText(body?.email) === "" ? "Email is required." : null,
    password: typeof body?.password !== "string" || body.password === "" ? "Password is required." : null,
  });
  return {
    errors,
    data: {
      email: normalizeEmail(body?.email),
      password: typeof body?.password === "string" ? body.password : "",
    },
  };
}

// ---- Profile and preferences (FR-AUTH-07) ----------------------------------

/**
 * Turn the text of an optional number input into a value for a JSON body.
 * @param {string} text e.g. "", "80" or "79.50"
 * @returns {number|null} null for empty text; NaN for text that is not a
 *   number (the validator then reports it)
 */
export function parseOptionalNumber(text) {
  const value = String(text ?? "").trim();
  return value === "" ? null : Number(value);
}

function validateBudget(value, label) {
  return isBlank(value) ? null : validateEuroAmount(value, label, { allowZero: true });
}

function validatePreferredCity(city, allowedCities) {
  if (isBlank(city)) return null; // optional: no preferred city
  // Strict equality against known city names, so objects such as { "$ne": "" } never match.
  return allowedCities.includes(city) ? null : "Choose a city from the list.";
}

/**
 * Validate PATCH /api/account/profile: { name, preferences: { minBudget, maxBudget, city } }.
 * Only these fields are read and returned. A role, email or passwordHash in
 * the body is ignored, so they can never be changed through the profile.
 * Budgets are per night in EUR and optional (null clears them); the city
 * must be one of `allowedCities` (cities with an active hotel).
 * @param {object} body request body
 * @param {string[]} allowedCities the cities the user can choose from
 * @returns {{errors: object, data: {name: string, preferences: {minBudget: number|null, maxBudget: number|null, city: string|null}}}}
 *   errors use the flat field names name, minBudget, maxBudget, city and preferences
 */
export function validateProfileInput(body, allowedCities) {
  const preferencesGiven = body?.preferences !== undefined && body?.preferences !== null;
  const preferences = isPlainObject(body?.preferences) ? body.preferences : {};
  const { minBudget, maxBudget, city } = preferences;

  const errors = collectErrors({
    name: validateName(body?.name),
    preferences: preferencesGiven && !isPlainObject(body.preferences) ? "Preferences must be an object." : null,
    minBudget: validateBudget(minBudget, "Minimum budget"),
    maxBudget: validateBudget(maxBudget, "Maximum budget"),
    city: validatePreferredCity(city, allowedCities),
  });
  if (!errors.minBudget && !errors.maxBudget && !isBlank(minBudget) && !isBlank(maxBudget) && maxBudget < minBudget) {
    errors.maxBudget = "Maximum budget must not be below the minimum budget.";
  }

  return {
    errors,
    data: {
      name: trimmedText(body?.name),
      preferences: {
        minBudget: isBlank(minBudget) ? null : minBudget,
        maxBudget: isBlank(maxBudget) ? null : maxBudget,
        city: isBlank(city) ? null : city,
      },
    },
  };
}

// ---- Hotels and rooms (FR-ADMIN-07) ----------------------------------------

function validateAmenities(value) {
  if (value === undefined) return null; // optional
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    return "Amenities must be a list of text values.";
  }
  const items = uniqueTrimmed(value);
  if (items.length > MAX_AMENITIES) return `Add at most ${MAX_AMENITIES} amenities.`;
  if (items.some((item) => item.length > MAX_AMENITY_LENGTH)) {
    return `Each amenity must be at most ${MAX_AMENITY_LENGTH} characters.`;
  }
  return null;
}

function isHttpUrl(text) {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol) && text.length <= MAX_IMAGE_URL_LENGTH;
  } catch {
    return false;
  }
}

// A-05: images are URLs. Only http(s) is allowed, so values like
// "javascript:alert(1)" can never end up in an <img src>.
function validateImageUrls(value) {
  if (value === undefined) return null; // optional
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    return "Images must be a list of URLs.";
  }
  const urls = uniqueTrimmed(value);
  if (urls.length > MAX_IMAGES) return `Add at most ${MAX_IMAGES} images.`;
  const badIndex = urls.findIndex((url) => !isHttpUrl(url));
  if (badIndex !== -1) {
    return `Image ${badIndex + 1} is not a valid URL. It must start with http:// or https://.`;
  }
  return null;
}

function validateCapacity(capacity) {
  if (isBlank(capacity)) return "Capacity is required.";
  // Number.isInteger is false for strings, NaN and Infinity, so "5" is rejected.
  if (!Number.isInteger(capacity) || capacity < MIN_ROOM_CAPACITY || capacity > MAX_ROOM_CAPACITY) {
    return `Capacity must be a whole number from ${MIN_ROOM_CAPACITY} to ${MAX_ROOM_CAPACITY}.`;
  }
  return null;
}

function validatePricePerNight(price) {
  if (isBlank(price)) return "Price per night is required.";
  return validateEuroAmount(price, "Price per night", { allowZero: false });
}

/**
 * Validate a hotel for create and edit (FR-ADMIN-02, FR-ADMIN-07).
 * @param {object} body request body
 * @returns {{errors: object, data: object}} cleaned hotel fields
 */
export function validateHotelInput(body) {
  const errors = collectErrors({
    name: validateRequiredText(body?.name, "Name", MAX_HOTEL_NAME_LENGTH),
    city: validateRequiredText(body?.city, "City", MAX_CITY_LENGTH),
    address: validateRequiredText(body?.address, "Address", MAX_ADDRESS_LENGTH),
    description: validateRequiredText(body?.description, "Description", MAX_DESCRIPTION_LENGTH),
    amenities: validateAmenities(body?.amenities),
    images: validateImageUrls(body?.images),
  });
  return {
    errors,
    data: {
      name: trimmedText(body?.name),
      city: trimmedText(body?.city),
      address: trimmedText(body?.address),
      description: trimmedText(body?.description),
      amenities: cleanList(body?.amenities),
      images: cleanList(body?.images),
    },
  };
}

/**
 * Validate a room (FR-ADMIN-03, FR-ADMIN-07).
 * @param {object} body request body
 * @param {{requireHotelId?: boolean}} [options] hotelId is required when
 *   creating and ignored when editing (a room never moves to another hotel)
 * @returns {{errors: object, data: object}} cleaned room fields
 */
export function validateRoomInput(body, { requireHotelId = false } = {}) {
  const errors = collectErrors({
    hotelId: requireHotelId && !isObjectId(body?.hotelId) ? "Choose a valid hotel." : null,
    type: ROOM_TYPES.includes(body?.type) ? null : `Room type must be one of: ${ROOM_TYPES.join(", ")}.`,
    capacity: validateCapacity(body?.capacity),
    pricePerNight: validatePricePerNight(body?.pricePerNight),
    amenities: validateAmenities(body?.amenities),
    images: validateImageUrls(body?.images),
  });
  return {
    errors,
    data: {
      hotelId: body?.hotelId,
      type: body?.type,
      capacity: body?.capacity,
      pricePerNight: body?.pricePerNight,
      amenities: cleanList(body?.amenities),
      images: cleanList(body?.images),
    },
  };
}

/**
 * Validate the body of an activate/deactivate request: { "isActive": true }.
 * @param {object} body request body
 * @returns {{errors: object, data: {isActive: boolean}}}
 */
export function validateActiveInput(body) {
  const isBoolean = typeof body?.isActive === "boolean";
  return {
    errors: isBoolean ? {} : { isActive: "isActive must be true or false." },
    data: { isActive: body?.isActive },
  };
}

// ---- Pagination -------------------------------------------------------------

// ?page= is optional; when present it must be 1, 2, 3, ...
function validatePage(page) {
  return page && !/^[1-9]\d{0,5}$/.test(page) ? "Page must be a positive whole number." : null;
}

// ---- Admin booking list (FR-ADMIN-04) --------------------------------------

/**
 * Validate the filters of GET /api/admin/bookings. All are optional.
 * `from` / `to` filter on the check-in date (inclusive).
 * @param {{hotelId?: string, status?: string, from?: string, to?: string, page?: string}} query
 * @returns {{errors: object, data: object}} data.page is a number >= 1
 */
export function validateBookingFilters(query) {
  const { hotelId, status, from, to, page } = query;
  const errors = collectErrors({
    hotelId: hotelId && !isObjectId(hotelId) ? "Invalid hotel." : null,
    status: status && !BOOKING_STATUSES.includes(status) ? "Status must be confirmed or cancelled." : null,
    from: from && !isValidDateString(from) ? "Use the format YYYY-MM-DD." : null,
    to: to && !isValidDateString(to) ? "Use the format YYYY-MM-DD." : null,
    page: validatePage(page),
  });
  if (!errors.from && !errors.to && from && to && to < from) {
    errors.to = "The end date must not be before the start date.";
  }
  return { errors, data: { hotelId, status, from, to, page: page ? Number(page) : 1 } };
}

// ---- Search (FR-SEARCH-01, FR-SEARCH-05) -----------------------------------

// Guests arrive as text from the URL ("2"), so accept digits only:
// Number("") is 0 and Number("1e1") is 10, which a plain Number() check would let through.
function parseGuests(value) {
  return typeof value === "number" || /^\d{1,2}$/.test(String(value ?? "")) ? Number(value) : NaN;
}

/**
 * Validate a stay: dates (BR-03, see validateStay) and number of guests.
 * Used by the search and by the hotel page, which keeps the stay in its URL.
 * @param {{checkIn?: string, checkOut?: string, guests?: string|number}} query
 * @param {string} [today] YYYY-MM-DD in Helsinki (injectable for tests)
 * @returns {{errors: object, data: {checkIn: string, checkOut: string, guests: number}}}
 */
export function validateStayInput(query, today = todayInHelsinki()) {
  const guests = parseGuests(query?.guests);
  const errors = {
    ...validateStay(query?.checkIn, query?.checkOut, today),
    ...collectErrors({
      guests:
        Number.isInteger(guests) && guests >= 1 && guests <= MAX_GUESTS
          ? null
          : `Guests must be a whole number from 1 to ${MAX_GUESTS}.`,
    }),
  };
  return { errors, data: { checkIn: query?.checkIn, checkOut: query?.checkOut, guests } };
}

/**
 * Validate POST /api/bookings: { roomId, checkIn, checkOut, guests }.
 * Only these four fields are read. A price, user id or status in the body is
 * ignored, because the server works those out itself (FR-BOOK-05).
 * @param {object} body request body
 * @param {string} [today] YYYY-MM-DD in Helsinki (injectable for tests)
 * @returns {{errors: object, data: {roomId: string, checkIn: string, checkOut: string, guests: number}}}
 */
export function validateBookingInput(body, today = todayInHelsinki()) {
  const stay = validateStayInput(body, today);
  return {
    errors: { ...collectErrors({ roomId: isObjectId(body?.roomId) ? null : "Choose a valid room." }), ...stay.errors },
    data: { roomId: body?.roomId, ...stay.data },
  };
}

/**
 * Validate the search form: city, dates and guests are all required (FR-SEARCH-01).
 * The browser and the server run this same function.
 * @param {{city?: string, checkIn?: string, checkOut?: string, guests?: string|number}} query
 * @param {string} [today] YYYY-MM-DD in Helsinki (injectable for tests)
 * @returns {{errors: object, data: {city: string, checkIn: string, checkOut: string, guests: number}}}
 */
export function validateSearchInput(query, today = todayInHelsinki()) {
  const stay = validateStayInput(query, today);
  const cityError = validateRequiredText(query?.city, "City", MAX_CITY_LENGTH);
  return {
    errors: { ...collectErrors({ city: cityError }), ...stay.errors },
    data: { city: trimmedText(query?.city), ...stay.data },
  };
}

// A price filter from the URL: whole euros or euros with up to 2 decimals.
const PRICE_FILTER_PATTERN = /^\d{1,5}(\.\d{1,2})?$/;

function parsePriceFilter(value, label) {
  if (isBlank(value)) return { price: null, error: null };
  if (!PRICE_FILTER_PATTERN.test(String(value)) || Number(value) > MAX_PRICE_PER_NIGHT_EUR) {
    return { price: null, error: `${label} must be a number from 0 to ${MAX_PRICE_PER_NIGHT_EUR}.` };
  }
  return { price: Number(value), error: null };
}

/**
 * Validate the result filters (FR-SEARCH-05). All are optional.
 * Invalid values come back as null in `data`, so the results page can simply
 * ignore a broken filter in the URL while the API reports it as an error.
 * @param {{minPrice?: string, maxPrice?: string, type?: string}} query
 * @returns {{errors: object, data: {minPrice: number|null, maxPrice: number|null, type: string|null}}}
 */
export function validateResultFilters(query) {
  const min = parsePriceFilter(query?.minPrice, "Minimum price");
  const max = parsePriceFilter(query?.maxPrice, "Maximum price");
  const typeIsValid = isBlank(query?.type) || ROOM_TYPES.includes(query.type);
  const errors = collectErrors({
    minPrice: min.error,
    maxPrice:
      max.error ??
      (min.price !== null && max.price !== null && max.price < min.price
        ? "Maximum price must not be below the minimum price."
        : null),
    type: typeIsValid ? null : `Room type must be one of: ${ROOM_TYPES.join(", ")}.`,
  });
  return {
    errors,
    data: {
      minPrice: errors.minPrice ? null : min.price,
      maxPrice: errors.maxPrice ? null : max.price,
      type: typeIsValid && !isBlank(query?.type) ? query.type : null,
    },
  };
}

/**
 * Validate how a result list is shown: the filters (FR-SEARCH-05), the order
 * (FR-SEARCH-06) and the page (FR-SEARCH-07). All are optional.
 * Like validateResultFilters, a broken value falls back to its default in
 * `data` (no filter, cheapest first, page 1), so the /search page ignores it
 * while the API reports it as an error.
 * @param {{minPrice?: string, maxPrice?: string, type?: string, sort?: string, page?: string}} query
 * @returns {{errors: object, data: {minPrice: number|null, maxPrice: number|null, type: string|null, sort: string, page: number}}}
 */
export function validateResultOptions(query) {
  const filters = validateResultFilters(query);
  const sortIsValid = isBlank(query?.sort) || SEARCH_SORTS.includes(query.sort);
  const pageError = validatePage(query?.page);
  return {
    errors: {
      ...filters.errors,
      ...collectErrors({
        sort: sortIsValid ? null : `Sort must be one of: ${SEARCH_SORTS.join(", ")}.`,
        page: pageError,
      }),
    },
    data: {
      ...filters.data,
      sort: sortIsValid && !isBlank(query?.sort) ? query.sort : DEFAULT_SEARCH_SORT,
      page: pageError || isBlank(query?.page) ? 1 : Number(query.page),
    },
  };
}

/**
 * Validate GET /api/rooms/search: the search plus the result options.
 * @param {object} query plain object of the URL query values
 * @param {string} [today] YYYY-MM-DD in Helsinki (injectable for tests)
 * @returns {{errors: object, data: object}} data has city, checkIn, checkOut,
 *   guests, minPrice, maxPrice, type, sort and page (a number >= 1)
 */
export function validateRoomSearchQuery(query, today = todayInHelsinki()) {
  const search = validateSearchInput(query, today);
  const options = validateResultOptions(query);
  return {
    errors: { ...search.errors, ...options.errors },
    data: { ...search.data, ...options.data },
  };
}
