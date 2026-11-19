/*
 * Give an existing account the admin role (FR-AUTH-06).
 *
 *   node scripts/make-admin.js someone@example.com
 *   npm run make-admin -- someone@example.com
 *
 * The register API always creates "user" accounts, so this script (run by a
 * team member with database access) is the way to create the first admin.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import User from "../models/User.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: node scripts/make-admin.js <email>");
    process.exit(1);
  }

  // Next.js loads .env.local automatically, but a plain Node script does not.
  try {
    process.loadEnvFile(path.join(projectRoot, ".env.local"));
  } catch {
    // No .env.local: fall back to variables already set in the shell.
  }
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "admin" } },
      { returnDocument: "after" }, // return the updated user
    );
    if (!user) {
      console.error(`No account found with email ${email}. Register it on the website first.`);
      process.exitCode = 1;
      return;
    }
    console.log(`${user.email} (${user.name}) is now an admin.`);
    console.log("They must log out and log in again to get an admin session.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("make-admin failed:", error.message);
  process.exit(1);
});
