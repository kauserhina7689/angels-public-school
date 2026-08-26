import { z } from "zod";

export const saveMarkSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  examType: z.string().min(1),
  studentId: z.string().min(1),
  obtained: z.number().min(0),
  absent: z.boolean(),
});

export type SaveMarkData = z.infer<typeof saveMarkSchema>;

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

export type SaveAllMarksData = z.infer<typeof saveAllMarksSchema>;
