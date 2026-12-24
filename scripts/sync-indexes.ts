import mongoose from "mongoose";
import { StudentModel } from "../src/server/DB/models/student";
import { MarksModel } from "../src/server/DB/models/marks";
import { AttendanceModel } from "../src/server/DB/models/attendance";
import { AssignmentModel } from "../src/server/DB/models/assignment";
import { ClassModel } from "../src/server/DB/models/Class";
import { HolidayModel } from "../src/server/DB/models/holiday";
import { Session } from "../src/server/DB/models/session";
import { AnnounementsModel } from "../src/server/DB/models/announcements";
import { UserModel } from "../src/server/DB/models/User";
import { ClassStudentRelationModel } from "../src/server/DB/models/ClassStudentRelation";
import { FeeStructureModel } from "../src/server/DB/models/FeeStructure";
import { FeePaymentModel } from "../src/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "../src/server/DB/models/StudentFeeCustomization";

async function syncAllIndexes() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is missing in environment variables.");
  }

  console.log("Connecting to MongoDB to synchronize indexes...");
  await mongoose.connect(uri);

  const modelsToSync: { name: string; model: mongoose.Model<any> }[] = [
    { name: "Student", model: StudentModel },
    { name: "ClassStudentRelation", model: ClassStudentRelationModel },
    { name: "Marks", model: MarksModel },
    { name: "Attendance", model: AttendanceModel },
    { name: "Assignment", model: AssignmentModel },
    { name: "Class", model: ClassModel },
    { name: "Holiday", model: HolidayModel },
    { name: "Session", model: Session },
    { name: "Announcements", model: AnnounementsModel },
    { name: "User", model: UserModel },
    { name: "FeeStructure", model: FeeStructureModel },
    { name: "FeePayment", model: FeePaymentModel },
    { name: "StudentFeeCustomization", model: StudentFeeCustomizationModel },
  ];

  console.log("\n================ SYNCHRONIZING DATABASE INDEXES ================");
  for (const { name, model } of modelsToSync) {
    try {
      console.log(`Building & syncing indexes for [${name}]...`);
      await model.syncIndexes();
      const indexes = await model.collection.indexes();
      console.log(`✓ [${name}] has ${indexes.length} active indexes:`);
      for (const idx of indexes) {
        console.log(`   - ${idx.name}: ${JSON.stringify(idx.key)}`);
      }
    } catch (err) {
      console.error(`✕ Error syncing indexes for [${name}]:`, err);
    }
  }
  console.log("=================================================================\n");

  await mongoose.disconnect();
  console.log("Database connection closed. All indexes synchronized successfully!");
}

syncAllIndexes().catch((err) => {
  console.error("Index synchronization failed:", err);
  process.exit(1);
});
