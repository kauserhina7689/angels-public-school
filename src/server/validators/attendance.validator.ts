import { z } from "zod";

export const attendanceStatusSchema = z.enum(["present", "absent", "leave"]);

export const attendanceItemSchema = z.object({
  student_id: z.string().min(1),
  class_id: z.string().min(1),
  date: z.string().min(1),
  status: attendanceStatusSchema,
});

export const markAttendanceSchema = z.object({
  records: z.array(attendanceItemSchema).default([]),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
