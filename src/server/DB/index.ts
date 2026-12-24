import mongoose from "mongoose";
import "./models/Class";
import "./models/student";
import "./models/session";
import "./models/ClassStudentRelation";
import "./models/FeeStructure";
import "./models/FeePayment";
import "./models/StudentFeeCustomization";
import "./models/User";
import "./models/marks";
import "./models/attendance";
import "./models/assignment";
import "./models/holiday";

declare global {
  var mongooseCache: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  } | undefined;
}

const cached = global.mongooseCache ?? { conn: null, promise: null };
if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState >= 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error("MONGO_URI environment variable is missing in .env");
    }

    const opts: mongoose.ConnectOptions = {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose.connect(uri, opts).then((m) => {
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    console.error("Error while connecting to database", error);
    throw error;
  }

  return cached.conn;
}
