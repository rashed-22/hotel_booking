import connectDB from "@/lib/db";
import Booking from "@/models/Booking";
import BookingLock from "@/models/BookingLock";
import Hotel from "@/models/Hotel";
import Room from "@/models/Room";
import { calculateTotalPrice, findAvailableRoomIds, nightsBetween } from "@/lib/availability";
import { generateBookingReference, isBookingReference } from "@/lib/bookingReference";
import { canCancelBooking, lastCancellationDate, stayNights } from "@/lib/bookingRules";
import { MAX_PAST_BOOKINGS, MAX_REFERENCE_ATTEMPTS, MAX_UPCOMING_BOOKINGS } from "@/lib/constants";
import { todayInHelsinki } from "@/lib/dates";
import { pluralize } from "@/lib/format";
import { serializeBookingFields, serializeUserBooking } from "@/lib/serializers";

/*
 * Booking business logic (FR-BOOK-02..08, NFR-REL-01). Route handlers and
 * pages call these functions; they never talk to the Booking model directly.
 *
 * Functions that can fail for a business reason return { problem } instead of
 * throwing. A problem has the API error code, the HTTP status and a message
 * that is safe to show, so the API and the booking page say the same thing.
 */

const PROBLEMS = {
  ROOM_NOT_FOUND: {
    status: 404,
    message: "This room cannot be booked any more. It may have been removed from the site.",
  },
  TOO_MANY_GUESTS: { status: 400, message: "This room is too small for that many guests." },
  ROOM_UNAVAILABLE: {
    status: 409,
    message:
      "Sorry, this room has just been booked by someone else for these dates. Please choose other dates or another room.",
  },
  BOOKING_NOT_FOUND: { status: 404, message: "Booking not found." },
  ALREADY_CANCELLED: { status: 409, message: "This booking is already cancelled." },
  CANCELLATION_CLOSED: {
    status: 409,
    message: "This booking can no longer be cancelled. Cancellation is possible until the day before check-in.",
  },
};

/**
 * @param {keyof PROBLEMS} code
 * @param {{message?: string, hotel?: object}} [details] a more specific message,
 *   and the hotel when it is known (the booking page links back to its city)
 * @returns {{problem: {code: string, status: number, message: string, hotel: object|null}}}
 */
function bookingProblem(code, { message, hotel = null } = {}) {
  return { problem: { code, status: PROBLEMS[code].status, message: message ?? PROBLEMS[code].message, hotel } };
}

const HOTEL_FIELDS = "name city address images";

function toHotelInfo(hotel) {
  return {
    id: String(hotel._id),
    name: hotel.name,
    city: hotel.city,
    address: hotel.address,
    image: hotel.images?.[0] ?? null,
  };
}

// ---- Summary and price (FR-BOOK-02, FR-BOOK-03, FR-BOOK-05) -----------------

/**
 * Check that a room can be booked for a stay and work out the price, all on
 * the server. Used by the booking page (summary) and again by createBooking
 * when the user confirms (FR-BOOK-03), so both always agree.
 * @param {{roomId: string, checkIn: string, checkOut: string, guests: number}} stay validated input
 * @returns {Promise<{quote: object}|{problem: object}>} quote = hotel, room,
 *   stay, nights and totalPrice (BR-04)
 */
export async function getBookingQuote({ roomId, checkIn, checkOut, guests }) {
  await connectDB();
  const room = await Room.findOne({ _id: roomId, isActive: true })
    .select("hotelId type capacity pricePerNight images")
    .lean();
  // A room in a deactivated hotel cannot be booked either (FR-ADMIN-02).
  const hotel = room && (await Hotel.findOne({ _id: room.hotelId, isActive: true }).select(HOTEL_FIELDS).lean());
  if (!room || !hotel) return bookingProblem("ROOM_NOT_FOUND");

  const hotelInfo = toHotelInfo(hotel);
  if (guests > room.capacity) {
    return bookingProblem("TOO_MANY_GUESTS", {
      message: `This room sleeps up to ${pluralize(room.capacity, "guest")}. Please choose a bigger room.`,
      hotel: hotelInfo,
    });
  }

  // Same availability rule as the search (BR-01, BR-02).
  const [freeRoomId] = await findAvailableRoomIds([room._id], checkIn, checkOut);
  if (!freeRoomId) return bookingProblem("ROOM_UNAVAILABLE", { hotel: hotelInfo });

  const nights = nightsBetween(checkIn, checkOut);
  return {
    quote: {
      hotel: hotelInfo,
      room: {
        id: String(room._id),
        type: room.type,
        capacity: room.capacity,
        pricePerNight: room.pricePerNight,
        image: room.images?.[0] ?? null,
      },
      checkIn,
      checkOut,
      guests,
      nights,
      // Price from the database, never from the browser (FR-BOOK-05, BR-04).
      totalPrice: calculateTotalPrice(room.pricePerNight, nights),
    },
  };
}

// ---- Create (FR-BOOK-03, FR-BOOK-04, NFR-REL-01) ---------------------------

const isDuplicateKeyError = (error) => error?.code === 11000;

/**
 * Save the booking AND one lock per night in ONE transaction.
 *
 * Why this prevents double booking (NFR-REL-01): BookingLock has a unique
 * index on (roomId, night). If two requests for overlapping dates arrive at
 * the same moment, both may pass the availability check above, but only one
 * can insert the lock for a shared night. MongoDB rejects the other one with
 * a duplicate-key error, its transaction is rolled back (so its booking is
 * not saved either), and that user gets 409 ROOM_UNAVAILABLE.
 *
 * Mongoose's connection.transaction() retries automatically when MongoDB
 * reports a temporary write conflict between the two transactions; the retry
 * then sees the committed lock and fails with the duplicate key.
 *
 * @param {object} fields booking fields without the reference
 * @returns {Promise<object|null>} the saved Booking document, or null if the room was taken
 */
async function saveBookingWithLocks(fields) {
  const mongoose = await connectDB();
  await BookingLock.init(); // make sure the unique index exists before the first lock is written
  const nights = stayNights(fields.checkIn, fields.checkOut);

  for (let attempt = 1; attempt <= MAX_REFERENCE_ATTEMPTS; attempt++) {
    try {
      return await mongoose.connection.transaction(async (session) => {
        const [booking] = await Booking.create([{ ...fields, reference: generateBookingReference() }], { session });
        await BookingLock.insertMany(
          nights.map((night) => ({ roomId: booking.roomId, night, bookingId: booking._id })),
          { session },
        );
        return booking;
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      // The reference was already taken (very rare): try again with a new one.
      if (error.keyPattern?.reference) continue;
      return null; // a night lock already exists: someone else has the room
    }
  }
  throw new Error("Could not create a unique booking reference.");
}

/**
 * Create a confirmed booking (FR-BOOK-03..05).
 * @param {{userId: string, roomId: string, checkIn: string, checkOut: string, guests: number}} input
 *   validated input; userId comes from the session, never from the request body
 * @returns {Promise<{booking: object}|{problem: object}>}
 */
export async function createBooking({ userId, ...stay }) {
  // FR-BOOK-03: check everything again now, not just when the page was opened.
  const { quote, problem } = await getBookingQuote(stay);
  if (problem) return { problem };

  const booking = await saveBookingWithLocks({
    userId,
    roomId: quote.room.id,
    hotelId: quote.hotel.id,
    checkIn: quote.checkIn,
    checkOut: quote.checkOut,
    guests: quote.guests,
    nights: quote.nights,
    totalPrice: quote.totalPrice,
    status: "confirmed",
  });
  if (!booking) return bookingProblem("ROOM_UNAVAILABLE", { hotel: quote.hotel });
  return { booking: serializeBookingFields(booking) };
}

// ---- Read (FR-BOOK-06, FR-BOOK-08) -----------------------------------------

// Adds the hotel and room info a booking card needs to a find/findOne query.
// populate batches its lookups with $in, so a list is not an N+1 query.
function withBookingDetails(query) {
  return query.populate("hotelId", HOTEL_FIELDS).populate("roomId", "type");
}

/** A booking for its owner, plus whether (and until when) it can be cancelled. */
function toOwnBooking(booking, today) {
  return {
    ...serializeUserBooking(booking),
    canCancel: canCancelBooking(booking, today),
    lastCancellationDate: lastCancellationDate(booking.checkIn),
  };
}

/**
 * The user's own bookings (FR-BOOK-06), split by date:
 *   upcoming = check-out after today (includes a stay that is going on now), soonest first
 *   past     = check-out today or earlier, most recent first
 * Cancelled bookings stay in their list and are shown with a "Cancelled" badge.
 * Only bookings with this userId are ever read (FR-BOOK-08).
 * @param {string} userId from the session
 * @param {string} [today] YYYY-MM-DD in Helsinki; injectable for tests
 * @returns {Promise<{upcoming: object[], past: object[]}>}
 */
export async function listUserBookings(userId, today = todayInHelsinki()) {
  await connectDB();
  const [upcoming, past] = await Promise.all([
    withBookingDetails(Booking.find({ userId, checkOut: { $gt: today } }))
      .sort({ checkIn: 1, createdAt: 1 })
      .limit(MAX_UPCOMING_BOOKINGS)
      .lean(),
    withBookingDetails(Booking.find({ userId, checkOut: { $lte: today } }))
      .sort({ checkIn: -1, createdAt: -1 })
      .limit(MAX_PAST_BOOKINGS)
      .lean(),
  ]);
  return {
    upcoming: upcoming.map((booking) => toOwnBooking(booking, today)),
    past: past.map((booking) => toOwnBooking(booking, today)),
  };
}

/**
 * One booking of this user by its reference (confirmation page).
 * @param {string} reference from the URL (any string is safe)
 * @param {string} userId from the session
 * @returns {Promise<object|null>} null if it does not exist OR belongs to someone else
 */
export async function getUserBookingByReference(reference, userId) {
  if (!isBookingReference(reference)) return null;
  await connectDB();
  const booking = await withBookingDetails(Booking.findOne({ reference, userId })).lean();
  return booking ? toOwnBooking(booking, todayInHelsinki()) : null;
}

// ---- Cancel (FR-BOOK-07, FR-ADMIN-05) --------------------------------------

/**
 * Cancel a confirmed booking and free its nights again, in one transaction:
 * the status change and the deletion of its locks happen together or not at
 * all. The update only matches a still-confirmed booking, so two clicks at
 * the same moment cannot both "succeed". Used by users and admins.
 * @param {object} filter which booking, e.g. { _id } or { _id, userId }
 * @returns {Promise<object|null>} the cancelled booking (lean), or null if no
 *   confirmed booking matched
 */
export async function cancelBookingAndReleaseRoom(filter) {
  const mongoose = await connectDB();
  return mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findOneAndUpdate(
      { ...filter, status: "confirmed" },
      { $set: { status: "cancelled", cancelledAt: new Date() } },
      { returnDocument: "after", session },
    ).lean();
    // Bookings made before the lock collection existed simply have no locks.
    if (booking) await BookingLock.deleteMany({ bookingId: booking._id }, { session });
    return booking;
  });
}

/**
 * A user cancels their own booking (FR-BOOK-07, FR-BOOK-08).
 * Someone else's booking gives the same answer as a missing one (404), so the
 * API never reveals that a booking id exists.
 * @param {string} bookingId validated ObjectId string
 * @param {string} userId from the session
 * @param {string} [today] YYYY-MM-DD in Helsinki; injectable for tests
 * @returns {Promise<{booking: object}|{problem: object}>}
 */
export async function cancelOwnBooking(bookingId, userId, today = todayInHelsinki()) {
  await connectDB();
  const booking = await Booking.findOne({ _id: bookingId, userId }).select("status checkIn").lean();
  if (!booking) return bookingProblem("BOOKING_NOT_FOUND");
  if (booking.status === "cancelled") return bookingProblem("ALREADY_CANCELLED");
  if (!canCancelBooking(booking, today)) return bookingProblem("CANCELLATION_CLOSED");

  const cancelled = await cancelBookingAndReleaseRoom({ _id: bookingId, userId });
  // null: it was cancelled in another tab between the two steps above.
  if (!cancelled) return bookingProblem("ALREADY_CANCELLED");
  return { booking: { ...serializeBookingFields(cancelled), canCancel: false } };
}
