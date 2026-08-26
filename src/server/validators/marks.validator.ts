import { z } from "zod";

export const listMarksQuerySchema = z.object({
  classname: z.string().min(1, "Class is required"),
  subject: z.string().min(1, "Subject is required"),
  exam: z.string().min(1, "Exam is required"),
});

export type ListMarksQuery = z.infer<typeof listMarksQuerySchema>;

export const saveMarkSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  examType: z.string().min(1),
  studentId: z.string().min(1),
  obtained: z.number().min(0),
  absent: z.boolean(),
});

export type SaveMarkInput = z.infer<typeof saveMarkSchema>;

export const saveAllMarksSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  examType: z.string().min(1),
  marks: z.array(
    z.object({
      studentId: z.string().min(1),
      obtained: z.number().min(0),
      absent: z.boolean(),
    })
  ),
});

export type SaveAllMarksInput = z.infer<typeof saveAllMarksSchema>;
