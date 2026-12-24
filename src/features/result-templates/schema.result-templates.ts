import { z } from "zod";

export const resultTemplateExamFormSchema = z.object({
  key: z.string().trim().min(1, "Key is required"),
  label: z.string().trim().min(1, "Exam label is required"),
  shortLabel: z.string().trim().max(20).optional(),
  maxMarks: z.coerce.number().positive("Must be > 0"),
  order: z.coerce.number().int().min(0),
  includeInTotal: z.boolean(),
  group: z.string().trim().max(40).optional(),
});

export const gradingBandFormSchema = z
  .object({
    min: z.coerce.number().min(0).max(100),
    max: z.coerce.number().min(0).max(100),
    grade: z.string().trim().min(1, "Required").max(10),
  })
  .refine((b) => b.min <= b.max, { message: "Min ≤ Max", path: ["max"] });

export const resultTemplateFormSchema = z.object({
  name: z.string().trim().min(2, "Template name is required").max(80),
  isDefault: z.boolean(),
  exams: z
    .array(resultTemplateExamFormSchema)
    .min(1, "Add at least one exam")
    .refine(
      (exams) => {
        const keys = exams.map((e) => e.key.trim().toLowerCase());
        return new Set(keys).size === keys.length;
      },
      { message: "Exam keys must be unique", path: ["exams"] }
    ),
  columns: z.object({
    showMaxMarksPerExam: z.boolean(),
    showSubjectTotal: z.boolean(),
    showSubjectGrade: z.boolean(),
    showGroupSubtotals: z.boolean(),
    showExamTotalsRow: z.boolean(),
    showExamPercentageRow: z.boolean(),
    showAttendance: z.boolean(),
    showPosition: z.boolean(),
    showRemarks: z.boolean(),
  }),
  rules: z.object({
    excludeGradeSubjectsFromTotal: z.boolean(),
    passPercentage: z.coerce.number().min(0).max(100),
    gradingScale: z.array(gradingBandFormSchema).min(1, "Add at least one grade band"),
  }),
});

export type ResultTemplateFormValues = z.infer<typeof resultTemplateFormSchema>;
