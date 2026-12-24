import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { UserModel } from "../src/server/DB/models/User";

const ADMIN_MOBILE = 1234567890;
const ADMIN_PASSWORD = "Password@123";

async function seedAdmin() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing in environment variables.");
  await mongoose.connect(process.env.MONGO_URI);

  await UserModel.findOneAndUpdate(
    { mobileNumber: ADMIN_MOBILE },
    {
      $set: {
        name: "School Administrator",
        role: "admin",
        isActive: true,
        passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log("Bootstrap administrator seeded successfully.");
}

seedAdmin()
  .catch((error) => {
    console.error("Failed to seed bootstrap administrator:", error);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.disconnect());
