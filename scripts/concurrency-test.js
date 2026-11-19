/*
 * Double-booking demo (NFR-REL-01): npm run test:concurrency
 *
 * Two different users try to book the SAME room for the SAME dates at the
 * SAME moment, through the real API of a running server. Exactly one may
 * succeed; the other must get 409 ROOM_UNAVAILABLE.
 *
 *   npm run dev                                     (in another terminal)
 *   npm run test:concurrency                        -> http://localhost:3000
 *   npm run test:concurrency -- https://<site>.vercel.app
 *
 * What it does:
 *   1. creates two temporary test users directly in the database,
 *   2. picks an active room and a stay that is free (about 10 months ahead),
 *   3. logs both users in through POST /api/auth/login,
 *   4. sends both POST /api/bookings requests at once (Promise.all), each
 *      with a fake price of 0.01 EUR to show the server ignores it (FR-BOOK-05),
 *   5. prints who won and checks the database,
 *   6. ALWAYS deletes the test users, their bookings and their night locks,
 *      also when something fails (the database is shared with the live site).
 */
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import BookingLock from "../models/BookingLock.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { AUTH_COOKIE } from "../lib/constants.js";
import { addDays, todayInHelsinki } from "../lib/dates.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = (process.argv[2] || process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

// Every test account matches this pattern, so leftovers from an interrupted
// earlier run are cleaned up too.
const TEST_EMAIL_DOMAIN = "concurrency-test.booknsnooze.test";
const TEST_EMAIL_PATTERN = /@concurrency-test\.booknsnooze\.test$/;
const STAY_NIGHTS = 2;
const FIRST_TRY_DAYS_AHEAD = 300; // far ahead, where real bookings are unlikely
const DAYS_BETWEEN_TRIES = 7;
const MAX_TRIES = 8;
const FAKE_CLIENT_PRICE = 0.01;

// ---- Setup -------------------------------------------------------------------

function loadEnvironment() {
  // Next.js loads .env.local itself, but a plain Node script does not.
  try {
    process.loadEnvFile(path.join(projectRoot, ".env.local"));
  } catch {
    // No .env.local: use variables already set in the shell.
  }
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set. Add it to .env.local first.");
}

/** Two users with random passwords (letters + digits, FR-AUTH-02). */
async function createTestUsers() {
  const runId = crypto.randomBytes(4).toString("hex");
  const users = [];
  for (const name of ["Alice", "Bob"]) {
    const password = `${crypto.randomBytes(9).toString("base64url")}a1`;
    const email = `${name.toLowerCase()}-${runId}@${TEST_EMAIL_DOMAIN}`;
    // Cost 4 is enough for a throw-away account and keeps the script fast.
    await User.create({ name: `${name} (test)`, email, role: "user", passwordHash: await bcrypt.hash(password, 4) });
    users.push({ name, email, password });
  }
  return users;
}

/** First active room (cheapest first) in an active hotel. */
async function pickRoom() {
  const activeHotelIds = await Hotel.find({ isActive: true }).distinct("_id");
  const room = await Room.findOne({ isActive: true, hotelId: { $in: activeHotelIds } })
    .sort({ pricePerNight: 1 })
    .populate("hotelId", "name city")
    .lean();
  if (!room) throw new Error("No active room found. Run npm run seed first.");
  return room;
}

/** A stay with no confirmed booking and no lock on this room (BR-01 overlap rule). */
async function findFreeStay(roomId) {
  const today = todayInHelsinki();
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const checkIn = addDays(today, FIRST_TRY_DAYS_AHEAD + attempt * DAYS_BETWEEN_TRIES);
    const checkOut = addDays(checkIn, STAY_NIGHTS);
    const [booked, locked] = await Promise.all([
      Booking.exists({ roomId, status: "confirmed", checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn } }),
      BookingLock.exists({ roomId, night: { $gte: checkIn, $lt: checkOut } }),
    ]);
    if (!booked && !locked) return { checkIn, checkOut };
  }
  throw new Error("Could not find free dates for the test room.");
}

// ---- HTTP --------------------------------------------------------------------

async function logIn({ email, password }) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error(`Login failed for ${email}: HTTP ${response.status}`);
  const sessionCookie = response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${AUTH_COOKIE}=`));
  if (!sessionCookie) throw new Error("The login response had no session cookie.");
  return sessionCookie.split(";")[0]; // "bns_token=..."
}

async function postBooking(cookie, body) {
  const startedAt = Date.now();
  const response = await fetch(`${baseUrl}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data, ms: Date.now() - startedAt };
}

// ---- Report ------------------------------------------------------------------

function describeResult(user, result) {
  if (result.status === 201) {
    const { reference, totalPrice } = result.data.booking;
    return `${user.name}: HTTP 201 BOOKED   ${reference}, total EUR ${totalPrice} (${result.ms} ms)`;
  }
  const error = result.data?.error;
  return `${user.name}: HTTP ${result.status} REFUSED  ${error?.code ?? "?"}: ${error?.message ?? ""} (${result.ms} ms)`;
}

async function runTest(users) {
  const room = await pickRoom();
  const stay = await findFreeStay(room._id);
  const expectedTotal = Math.round(room.pricePerNight * STAY_NIGHTS * 100) / 100;

  console.log(`Server: ${baseUrl}`);
  console.log(`Room:   ${room.type} at ${room.hotelId.name}, ${room.hotelId.city} (EUR ${room.pricePerNight} / night)`);
  console.log(
    `Stay:   ${stay.checkIn} -> ${stay.checkOut} (${STAY_NIGHTS} nights, expected total EUR ${expectedTotal})\n`,
  );

  const cookies = await Promise.all(users.map(logIn));
  const body = { roomId: String(room._id), ...stay, guests: 1, totalPrice: FAKE_CLIENT_PRICE };

  console.log("Sending both booking requests at the same moment...\n");
  const results = await Promise.all(cookies.map((cookie) => postBooking(cookie, body)));
  results.forEach((result, index) => console.log("  " + describeResult(users[index], result)));

  const confirmedInDatabase = await Booking.countDocuments({
    roomId: room._id,
    status: "confirmed",
    checkIn: { $lt: stay.checkOut },
    checkOut: { $gt: stay.checkIn },
  });
  const winners = results.filter((result) => result.status === 201);
  const losers = results.filter((result) => result.status === 409 && result.data?.error?.code === "ROOM_UNAVAILABLE");
  const priceIgnored = winners.every((result) => result.data.booking.totalPrice === expectedTotal);

  console.log(`\nConfirmed bookings for this room and stay in the database: ${confirmedInDatabase}`);
  console.log(`Price sent by the client (EUR ${FAKE_CLIENT_PRICE}) ignored: ${priceIgnored ? "yes" : "NO"}`);
  const passed = winners.length === 1 && losers.length === 1 && confirmedInDatabase === 1 && priceIgnored;
  console.log(
    passed
      ? "\nPASS: exactly one booking succeeded (NFR-REL-01)."
      : "\nFAIL: expected exactly one success and one 409.",
  );
  return passed;
}

// ---- Cleanup -----------------------------------------------------------------

/** Delete every test user with their bookings and night locks. */
async function cleanUp() {
  const testUserIds = await User.find({ email: TEST_EMAIL_PATTERN }).distinct("_id");
  const testBookingIds = await Booking.find({ userId: { $in: testUserIds } }).distinct("_id");
  const [locks, bookings, users] = await Promise.all([
    BookingLock.deleteMany({ bookingId: { $in: testBookingIds } }),
    Booking.deleteMany({ _id: { $in: testBookingIds } }),
    User.deleteMany({ _id: { $in: testUserIds } }),
  ]);
  console.log(
    `\nCleanup: deleted ${bookings.deletedCount} test bookings, ${locks.deletedCount} night locks, ${users.deletedCount} test users.`,
  );
}

async function main() {
  loadEnvironment();
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  let passed = false;
  try {
    const users = await createTestUsers();
    passed = await runTest(users);
  } finally {
    await cleanUp();
    await mongoose.disconnect();
  }
  process.exitCode = passed ? 0 : 1;
}

main().catch((error) => {
  console.error("Concurrency test failed:", error.message);
  if (error.cause?.code === "ECONNREFUSED")
    console.error(`Is the server running at ${baseUrl}? Start it with npm run dev.`);
  process.exitCode = 1;
});
