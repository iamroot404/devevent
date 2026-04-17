import mongoose, { type Mongoose } from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Please define the MONGODB_URI environment variable.");
}

type MongooseConnectionCache = {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

// Reuse a single cache object across hot-reloads in development.
const globalWithMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseConnectionCache;
};

const mongooseCache =
  globalWithMongoose.mongooseCache ??
  (globalWithMongoose.mongooseCache = { conn: null, promise: null });

/**
 * Connect to MongoDB using a cached Mongoose connection.
 * This avoids opening multiple connections during development reloads.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (mongooseCache.conn) {
    return mongooseCache.conn;
  }

  if (!mongooseCache.promise) {
    // Create the initial connection promise once, then share it.
    mongooseCache.promise = mongoose
      .connect(MONGODB_URI as string, {
        bufferCommands: false,
      })
      .catch((error: unknown) => {
        // Allow future attempts if the current connection attempt fails.
        mongooseCache.promise = null;
        throw error;
      });
  }

  mongooseCache.conn = await mongooseCache.promise;
  return mongooseCache.conn;
}

export default connectToDatabase;
