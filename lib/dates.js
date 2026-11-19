/*
 * Date helpers. Dates are "YYYY-MM-DD" strings everywhere (CLAUDE.md rule 6)
 * and all calendar logic uses Finnish time (A-04). Plain functions, no
 * Next.js imports, so they are easy to unit-test.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseUtcDate(dateString) {
  return new Date(`${dateString}T00:00:00Z`);
}

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Check that a value is a real calendar date in YYYY-MM-DD format.
 * @param {unknown} value
 * @returns {boolean} false for "2026-02-30", "2026-1-5" and non-strings
 */
export function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = parseUtcDate(value);
  return !Number.isNaN(date.getTime()) && formatUtcDate(date) === value;
}

/**
 * Today's date in Finland (Europe/Helsinki), whatever the server's time zone.
 * @param {Date} [now] injectable for tests
 * @returns {string} YYYY-MM-DD
 */
export function todayInHelsinki(now = new Date()) {
  // The "en-CA" locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Helsinki" }).format(now);
}

// Wall-clock parts of a moment in Helsinki (h23: midnight is "00", never "24").
const HELSINKI_CLOCK = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Helsinki",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

// How far Helsinki is ahead of UTC at a moment: 2 h in winter, 3 h in summer.
function helsinkiOffsetMs(moment) {
  const parts = Object.fromEntries(HELSINKI_CLOCK.formatToParts(moment).map(({ type, value }) => [type, value]));
  const wallClockAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wallClockAsUtc - moment.getTime();
}

/**
 * The moment a Finnish calendar day starts, for comparing with timestamps
 * such as createdAt. The offset is read at 00:00 UTC of that day (02:00 or
 * 03:00 in Helsinki); Finland changes its clocks at 03:00/04:00, so that is
 * always the same offset as at Helsinki midnight.
 * @param {string} dateString YYYY-MM-DD
 * @returns {Date} e.g. "2026-11-01" -> 2026-10-31T22:00:00.000Z
 */
export function startOfDayInHelsinki(dateString) {
  const utcMidnight = parseUtcDate(dateString);
  return new Date(utcMidnight.getTime() - helsinkiOffsetMs(utcMidnight));
}

/**
 * Add days to a date string.
 * @param {string} dateString YYYY-MM-DD
 * @param {number} days may be negative
 * @returns {string} YYYY-MM-DD
 */
export function addDays(dateString, days) {
  return formatUtcDate(new Date(parseUtcDate(dateString).getTime() + days * MS_PER_DAY));
}

/**
 * Add calendar months to a date string (31 Jan + 1 month = 28/29 Feb).
 * @param {string} dateString YYYY-MM-DD
 * @param {number} months
 * @returns {string} YYYY-MM-DD
 */
export function addMonths(dateString, months) {
  const date = parseUtcDate(dateString);
  const dayOfMonth = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDayOfTargetMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(dayOfMonth, lastDayOfTargetMonth));
  return formatUtcDate(date);
}

/**
 * First day of the month a date is in.
 * @param {string} dateString YYYY-MM-DD
 * @returns {string} YYYY-MM-01
 */
export function startOfMonth(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

/**
 * The days of one month laid out for a calendar with weeks starting on
 * Monday (as in Finland). Empty cells before the 1st are null.
 * Example: a month starting on a Wednesday begins [null, null, "YYYY-MM-01", ...].
 * @param {string} monthStart YYYY-MM-01
 * @returns {(string|null)[]} date strings and leading nulls
 */
export function monthGrid(monthStart) {
  const first = parseUtcDate(monthStart);
  const leadingBlanks = (first.getUTCDay() + 6) % 7; // getUTCDay: Sunday = 0, so shift to Monday = 0
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const days = Array.from({ length: daysInMonth }, (_, index) => addDays(monthStart, index));
  return [...Array(leadingBlanks).fill(null), ...days];
}
