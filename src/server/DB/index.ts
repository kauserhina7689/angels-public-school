import mongoose from "mongoose";

export async function connectDB() {
  if (mongoose.connection.readyState >= 1) {
    return;
  }
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI environment variable is missing in .env");
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to database successfully!!");
  } catch (error) {
    console.error("Error while connecting to database", error);
  }
}
