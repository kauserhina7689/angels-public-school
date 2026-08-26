import { Types } from "mongoose";
import { getISTMiddayDate } from "@/lib/utils";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { MarkAttendanceInput } from "@/server/validators/attendance.validator";

export async function markAttendanceService(input: MarkAttendanceInput): Promise<{ inserted: number }> {
  const { absentStudents, presentStudents, date } = input;
  const istDate = getISTMiddayDate(date);

  const existing = await AttendanceModel.find({
    date: istDate,
    student_id: { $in: absentStudents.map((r) => r.student_id) },
    class_id: { $in: absentStudents.map((r) => r.class_id) },
  }).select("student_id class_id");

  const existingSet = new Set(existing.map((doc) => `${doc.student_id}-${doc.class_id}`));

  const filteredDocs = absentStudents
    .filter(({ student_id, class_id }) => !existingSet.has(`${student_id}-${class_id}`))
    .map(({ student_id, class_id }) => ({
      student_id: new Types.ObjectId(student_id),
      class_id: new Types.ObjectId(class_id),
      date: new Date(istDate),
    }));

  await AttendanceModel.deleteMany({
    date: istDate,
    student_id: { $in: presentStudents.map((s) => new Types.ObjectId(s.student_id)) },
    class_id: { $in: presentStudents.map((s) => new Types.ObjectId(s.class_id)) },
  });

  if (filteredDocs.length === 0) {
    return { inserted: 0 };
  }

  await AttendanceModel.insertMany(filteredDocs);
  return { inserted: filteredDocs.length };
}
