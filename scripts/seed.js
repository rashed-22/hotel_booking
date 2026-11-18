/*
 * Demo data (A-01): npm run seed
 *
 * WARNING: deletes ALL hotels, rooms, bookings and reviews first, then creates
 *   - 1 admin and 2 normal users (any existing users with the same emails are replaced),
 *   - 8 hotels in Oulu, Helsinki and Tampere with 3-5 rooms each.
 * Other users are left alone. Hotel names are made up; photos are free
 * Unsplash images (they show typical hotel interiors, not these exact hotels).
 *
 * All demo passwords are random on every run and printed at the end. To use a
 * fixed admin password, set SEED_ADMIN_PASSWORD (letters + digits, 8+ characters).
 */
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Review from "../models/Review.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { BCRYPT_COST } from "../lib/constants.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// lib/auth.js cannot be imported here (it uses the "@/" path alias and
// Next.js-only modules), so the seed hashes with bcrypt directly, using the
// same BCRYPT_COST (NFR-SEC-01).
const ADMIN_EMAIL = "admin@booknsnooze.test";
const DEMO_USERS = [
  { name: "Maija Meikäläinen", email: "maija@booknsnooze.test", role: "user" },
  { name: "Jukka Virtanen", email: "jukka@booknsnooze.test", role: "user" },
];

// ---- Images (free Unsplash photos, all checked to exist) -------------------
const photo = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;

const HOTEL_PHOTOS = [
  "1566073771259-6a8506099945",
  "1551882547-ff40c63fe5fa",
  "1542314831-068cd1dbfeeb",
  "1520250497591-112f2f40a3f4",
  "1564501049412-61c2a3083791",
  "1445019980597-93fa8acb246c",
  "1571896349842-33c89424de2d",
  "1584132967334-10e028bd69f7",
  "1496417263034-38ec4f0b665a",
  "1517840901100-8179e982acb7",
  "1455587734955-081b22074882",
  "1549294413-26f195200c16",
  "1564013799919-ab600027ffc6",
];
const ROOM_PHOTOS = [
  "1582719478250-c89cae4dc85b",
  "1611892440504-42a792e24d32",
  "1590490360182-c33d57733427",
  "1631049307264-da0ec9d70304",
  "1618773928121-c32242e63f39",
  "1578683010236-d716f9a3f461",
  "1595576508898-0ad5c879a061",
  "1591088398332-8a7791972843",
  "1560448204-e02f11c3d0e2",
  "1505693416388-ac5ce068fe85",
  "1522771739844-6a9f6d5f14af",
];

// `count` photos starting at `start`, wrapping around the pool.
const pick = (pool, start, count) =>
  Array.from({ length: count }, (_, i) => photo(pool[(start + i) % pool.length]));

// ---- Hotels and rooms ------------------------------------------------------
// buildRoom(type, capacity, pricePerNight, amenities[], roomPhotoStart, photoCount)
const buildRoom = (type, capacity, pricePerNight, amenities, start, count = 2) => ({
  type,
  capacity,
  pricePerNight,
  amenities,
  images: pick(ROOM_PHOTOS, start, count),
});

const HOTELS = [
  // ---- Oulu
  {
    name: "Hotel Pohjan Portti",
    city: "Oulu",
    address: "Kauppurienkatu 12, 90100",
    description:
      "A friendly hotel in the heart of Oulu, a two-minute walk from the market square and the Rotuaari pedestrian street. Rooms are bright and quiet, and breakfast is served with bread from a local bakery.",
    amenities: ["Free WiFi", "Breakfast buffet", "Sauna", "Bike rental", "Pet friendly"],
    images: pick(HOTEL_PHOTOS, 0, 3),
    rooms: [
      buildRoom("single", 1, 64, ["Desk", "Free WiFi", "Rain shower"], 0),
      buildRoom("double", 2, 89, ["Free WiFi", "Coffee machine", "Rain shower"], 1),
      buildRoom("double", 2, 109, ["Free WiFi", "Balcony", "Coffee machine"], 2, 3),
      buildRoom("family", 4, 149, ["Free WiFi", "Extra beds", "Kitchenette"], 3),
    ],
  },
  {
    name: "Oulu Riverside Inn",
    city: "Oulu",
    address: "Torikatu 8, 90100",
    description:
      "Modern rooms with a view over the Oulujoki river and the old harbour area. Guests enjoy a riverside terrace in summer and a warm lounge with a fireplace in winter.",
    amenities: ["Free WiFi", "River view", "Restaurant", "Terrace", "Parking"],
    images: pick(HOTEL_PHOTOS, 3, 4),
    rooms: [
      buildRoom("single", 1, 72, ["Free WiFi", "Desk", "River view"], 2),
      buildRoom("double", 2, 95, ["Free WiFi", "River view", "Mini fridge"], 3),
      buildRoom("double", 2, 118, ["Free WiFi", "River view", "Balcony"], 4),
      buildRoom("suite", 3, 189, ["Free WiFi", "Lounge area", "Bathtub", "River view"], 5, 3),
      buildRoom("family", 5, 159, ["Free WiFi", "Extra beds", "Mini fridge"], 6),
    ],
  },
  {
    name: "Villa Nordic Nest",
    city: "Oulu",
    address: "Isokatu 31, 90100",
    description:
      "A small boutique hotel in a restored 1920s building. Each of the few rooms is decorated in calm Nordic style, with natural wood, wool blankets and big windows.",
    amenities: ["Free WiFi", "Boutique style", "Breakfast included", "Quiet rooms"],
    images: pick(HOTEL_PHOTOS, 6, 2),
    rooms: [
      buildRoom("single", 1, 60, ["Free WiFi", "Breakfast included"], 7),
      buildRoom("double", 2, 85, ["Free WiFi", "Breakfast included", "Wool blankets"], 8),
      buildRoom("suite", 2, 135, ["Free WiFi", "Breakfast included", "Sitting area"], 9),
    ],
  },
  // ---- Helsinki
  {
    name: "Hotel Kaivopuisto Central",
    city: "Helsinki",
    address: "Mannerheimintie 24, 00100",
    description:
      "Stylish city hotel next to the central railway station and the main tram lines. Ideal for business and leisure guests who want to reach the sights, shops and the harbour on foot.",
    amenities: ["Free WiFi", "24h reception", "Fitness room", "Bar", "Air conditioning"],
    images: pick(HOTEL_PHOTOS, 8, 4),
    rooms: [
      buildRoom("single", 1, 110, ["Free WiFi", "Air conditioning", "Desk"], 0),
      buildRoom("double", 2, 145, ["Free WiFi", "Air conditioning", "Coffee machine"], 1),
      buildRoom("double", 2, 175, ["Free WiFi", "Air conditioning", "City view"], 2, 3),
      buildRoom("family", 4, 210, ["Free WiFi", "Two rooms", "Mini fridge"], 3),
      buildRoom("suite", 3, 250, ["Free WiFi", "Lounge area", "Bathtub", "City view"], 4),
    ],
  },
  {
    name: "Harbour Lights Helsinki",
    city: "Helsinki",
    address: "Pohjoisranta 6, 00170",
    description:
      "Light, airy rooms near the Market Square and the ferries to Suomenlinna. The rooftop sauna has a view across the Baltic Sea.",
    amenities: ["Free WiFi", "Rooftop sauna", "Sea view", "Breakfast buffet", "Luggage storage"],
    images: pick(HOTEL_PHOTOS, 11, 3),
    rooms: [
      buildRoom("single", 1, 98, ["Free WiFi", "Desk", "Rain shower"], 5),
      buildRoom("double", 2, 135, ["Free WiFi", "Sea view", "Coffee machine"], 6),
      buildRoom("double", 2, 160, ["Free WiFi", "Sea view", "Balcony"], 7),
      buildRoom("suite", 4, 235, ["Free WiFi", "Sea view", "Private sauna", "Lounge area"], 8, 3),
    ],
  },
  {
    name: "Töölö Park Stay",
    city: "Helsinki",
    address: "Runeberginkatu 40, 00260",
    description:
      "A calm, budget-friendly hotel near Töölö Bay and Sibelius Park. Good for longer stays: every room has a small kitchenette and there is a guest laundry.",
    amenities: ["Free WiFi", "Guest laundry", "Kitchenette", "Bike rental"],
    images: pick(HOTEL_PHOTOS, 1, 2),
    rooms: [
      buildRoom("single", 1, 79, ["Free WiFi", "Kitchenette"], 9),
      buildRoom("double", 2, 99, ["Free WiFi", "Kitchenette"], 10),
      buildRoom("family", 4, 139, ["Free WiFi", "Kitchenette", "Extra beds"], 0),
    ],
  },
  // ---- Tampere
  {
    name: "Hotel Tammerkoski",
    city: "Tampere",
    address: "Hämeenkatu 15, 33100",
    description:
      "Located by the Tammerkoski rapids in an old factory-town landscape. The hotel combines red-brick history with modern comfort, and the Finlayson area restaurants are a short walk away.",
    amenities: ["Free WiFi", "Sauna", "Restaurant", "Rapids view", "Parking"],
    images: pick(HOTEL_PHOTOS, 4, 4),
    rooms: [
      buildRoom("single", 1, 69, ["Free WiFi", "Desk"], 1),
      buildRoom("double", 2, 92, ["Free WiFi", "Rapids view", "Coffee machine"], 2),
      buildRoom("double", 2, 115, ["Free WiFi", "Rapids view", "Balcony"], 3),
      buildRoom("family", 4, 145, ["Free WiFi", "Extra beds", "Mini fridge"], 4),
    ],
  },
  {
    name: "Pyynikki Lake House",
    city: "Tampere",
    address: "Pyynikintie 7, 33200",
    description:
      "A relaxed hotel between the lakes Näsijärvi and Pyhäjärvi, close to the Pyynikki ridge and its famous doughnut café. Guests can borrow bikes and kayaks in summer.",
    amenities: ["Free WiFi", "Lake view", "Bike rental", "Breakfast buffet", "Sauna"],
    images: pick(HOTEL_PHOTOS, 9, 3),
    rooms: [
      buildRoom("single", 1, 66, ["Free WiFi", "Lake view"], 5),
      buildRoom("double", 2, 98, ["Free WiFi", "Lake view", "Coffee machine"], 6),
      buildRoom("suite", 3, 169, ["Free WiFi", "Lake view", "Private sauna", "Balcony"], 7, 3),
      buildRoom("family", 5, 155, ["Free WiFi", "Two rooms", "Kitchenette"], 8),
      buildRoom("double", 2, 78, ["Free WiFi", "Garden view"], 9),
    ],
  },
];

// ---- Script ----------------------------------------------------------------
/** Random password that always has a letter and a digit (FR-AUTH-02). */
function generatePassword() {
  return crypto.randomBytes(8).toString("base64url").slice(0, 10) + "a1";
}

/** Create the demo accounts and return them with their plain passwords for printing. */
async function createDemoUsers() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || generatePassword();
  const accounts = [
    { name: "Admin", email: ADMIN_EMAIL, role: "admin", password: adminPassword },
    ...DEMO_USERS.map((user) => ({ ...user, password: generatePassword() })),
  ];

  // Replace the demo accounts if they already exist; other users are untouched.
  await User.deleteMany({ email: { $in: accounts.map((account) => account.email) } });
  for (const { password, ...account } of accounts) {
    await User.create({ ...account, passwordHash: await bcrypt.hash(password, BCRYPT_COST) });
  }
  return accounts;
}

/** Create every hotel with its rooms; returns how many rooms were created. */
async function createHotelsWithRooms() {
  let roomCount = 0;
  for (const { rooms, ...hotelData } of HOTELS) {
    const hotel = await Hotel.create(hotelData);
    await Room.insertMany(rooms.map((roomData) => ({ ...roomData, hotelId: hotel._id })));
    roomCount += rooms.length;
  }
  return roomCount;
}

async function main() {
  // Next.js loads .env.local itself, but a plain Node script does not.
  try {
    process.loadEnvFile(path.join(projectRoot, ".env.local"));
  } catch {
    // No .env.local: use variables already set in the shell.
  }
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    console.log(`Seeding database "${mongoose.connection.name}"...`);

    // Reviews point at bookings, so they are cleared together with them.
    const [bookings, reviews, rooms, hotels] = await Promise.all([
      Booking.deleteMany({}),
      Review.deleteMany({}),
      Room.deleteMany({}),
      Hotel.deleteMany({}),
    ]);
    console.log(
      `Cleared ${hotels.deletedCount} hotels, ${rooms.deletedCount} rooms, ${bookings.deletedCount} bookings, ${reviews.deletedCount} reviews.`
    );

    const accounts = await createDemoUsers();
    const roomCount = await createHotelsWithRooms();

    console.log(`Created ${HOTELS.length} hotels with ${roomCount} rooms.`);
    console.log("\n=== Demo logins (passwords are random on every run) ===");
    for (const { role, email, password } of accounts) {
      console.log(`${role.padEnd(5)} ${email}  /  ${password}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
