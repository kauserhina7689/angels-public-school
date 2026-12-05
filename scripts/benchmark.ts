import mongoose from "mongoose";
import { listStudentsService } from "../src/server/services/student/list-students.service";
import { listClassesService } from "../src/server/services/class/list-classes.service";
import { listPopulatedClassesService } from "../src/server/services/class/list-populated-classes.service";
import { listHolidaysService } from "../src/server/services/holiday/list-holidays.service";
import { listAssignmentsService } from "../src/server/services/assignment/list-assignments.service";
import { getTabulationService } from "../src/server/services/result/get-tabulation.service";
import { getMonthlyAttendanceService } from "../src/server/services/attendance/get-monthly-attendance.service";
import { Session } from "../src/server/DB/models/session";
import { ClassModel } from "../src/server/DB/models/Class";

async function runBenchmark() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI missing");
  await mongoose.connect(uri);

  const activeSession = await Session.findOne({ name: "2025-26" }).lean() as unknown as { _id: { toString(): string } } | null;
  if (!activeSession) {
    console.log("Session 2025-26 not found, skipping benchmark");
    await mongoose.disconnect();
    return;
  }

  const sessionId = activeSession._id.toString();
  const classes = await ClassModel.find({ session: sessionId }).lean() as unknown as { _id: { toString(): string }; class_name?: string }[];
  const sampleClassId = classes[0]?._id?.toString() || "";

  console.log("\n================ RUNNING PERFORMANCE BENCHMARK ================");
  console.log(`Testing with Session: 2025-26 (${sessionId}), Class: ${classes[0]?.class_name || "N/A"}\n`);

  async function timeIt(label: string, fn: () => Promise<any>) {
    // Warm up
    await fn();
    const times: number[] = [];
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      const res = await fn();
      const duration = performance.now() - start;
      times.push(duration);
    }
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const min = Math.min(...times);
    const max = Math.max(...times);
    console.log(`⏱️  ${label.padEnd(45)} -> Avg: ${avg.toFixed(2)}ms (Min: ${min.toFixed(2)}ms, Max: ${max.toFixed(2)}ms)`);
  }

  await timeIt("1. List All Students (with populated classes)", () => listStudentsService({ sessionId }));
  await timeIt("2. List Classes (lean summary)", () => listClassesService(sessionId));
  await timeIt("3. List Populated Classes (all students)", () => listPopulatedClassesService(sessionId));
  await timeIt("4. List Holidays (indexed date scan)", () => listHolidaysService(sessionId));
  await timeIt("5. List Assignments (indexed date sort)", () => listAssignmentsService(sessionId));
  if (sampleClassId) {
    await timeIt("6. Tabulation & Results Matrix (Marks+Attendance)", () => getTabulationService(sessionId, sampleClassId));
  }
  await timeIt("7. Monthly Attendance Query (indexed date range)", () => getMonthlyAttendanceService("2025-10-01", sampleClassId));

  console.log("\n================================================================\n");
  await mongoose.disconnect();
}

runBenchmark().catch(console.error);
