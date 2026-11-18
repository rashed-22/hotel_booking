import mongoose from "mongoose";

/*
 * Cached MongoDB connection.
 *
 * In development Next.js reloads modules on every change, and on Vercel each
 * serverless instance is reused between requests. Without a cache every reload
 * or request would open a new connection and Atlas (free tier) would quickly
 * hit its connection limit. We therefore keep the connection (and the promise
 * of a connection in progress) on `globalThis`, which survives module reloads.
 */
let cached = globalThis._mongoose;

if (!cached) {
  cached = globalThis._mongoose = { conn: null, promise: null };
}

/**
 * Connect to MongoDB Atlas, reusing the cached connection.
 * @returns {Promise<typeof mongoose>} the connected mongoose instance
 */
export default async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local (see .env.example) and restart the dev server."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      // Fail fast instead of queueing queries while disconnected.
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Reset so the next request can try again instead of reusing a failed promise.
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
