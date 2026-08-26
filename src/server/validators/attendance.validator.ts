import { z } from "zod";

const attendanceRecordSchema = z.object({
  student_id: z.string().min(1),
  class_id: z.string().min(1),
});

export const markAttendanceSchema = z.object({
  absentStudents: z.array(attendanceRecordSchema),
  presentStudents: z.array(attendanceRecordSchema),
  date: z.string().optional(),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
