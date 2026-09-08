import { Types } from "mongoose";
import { MarkAttendanceInput } from "@/server/validators/attendance.validator";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { getISTMiddayDate } from "@/lib/utils";

export async function markAttendanceService(input: MarkAttendanceInput) {
  const { records } = input;
  const operations: Parameters<typeof AttendanceModel.bulkWrite>[0] = [];
  let upsertedCount = 0;
  let deletedCount = 0;

  console.log("--- markAttendanceService Start ---");
  console.log(`Processing ${records.length} records`);

  for (const r of records) {
    if (!Types.ObjectId.isValid(r.student_id) || !Types.ObjectId.isValid(r.class_id)) {
      console.log(`Invalid ObjectId skipped: student=${r.student_id}, class=${r.class_id}`);
      continue;
    }

    const filter = {
      student_id: new Types.ObjectId(r.student_id),
      class_id: new Types.ObjectId(r.class_id),
      date: getISTMiddayDate(r.date),
    };
    
    console.log(`Record processing: status=${r.status}, student=${r.student_id}, date=${r.date}, evaluatedDate=${filter.date.toISOString()}`);

    if (r.status === "present") {
      // "present" is the default — delete any explicit DB record to save space
      operations.push({
        deleteMany: { filter },
      });
      deletedCount++;
    } else {
      // "absent" or "leave" — persist exception in DB
      operations.push({
        updateOne: {
          filter,
          update: {
            $set: {
              status: r.status,
            },
          },
          upsert: true,
        },
      });
      upsertedCount++;
    }
  }

  console.log(`Operations built: ${operations.length}`);

  if (operations.length > 0) {
    // MongoDB bulkWrite has a limit of 100,000 operations, batch them if needed
    const BATCH_SIZE = 500;
    for (let i = 0; i < operations.length; i += BATCH_SIZE) {
      const batch = operations.slice(i, i + BATCH_SIZE);
      const res = await AttendanceModel.bulkWrite(batch, { ordered: false });
      console.log(`BulkWrite batch ${i / BATCH_SIZE + 1} completed`, res);
    }
  }

  console.log("--- markAttendanceService End ---");

  return { upserted: upsertedCount, deleted: deletedCount };
}
