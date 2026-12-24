import { z } from "zod";
import { DEFAULT_RESULT_COLUMNS, DEFAULT_RESULT_RULES, GRADING_SCALE } from "@/config/exams.config";

export const resultTemplateExamSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Exam key is required")
    .regex(/^[a-zA-Z0-9_-]+$/, "Exam key must contain only letters, numbers, underscores, or hyphens"),
  label: z.string().trim().min(1, "Exam label is required"),
  shortLabel: z.string().trim().max(20).optional(),
  maxMarks: z.coerce.number().positive("Max marks must be greater than 0"),
  order: z.coerce.number().int().min(0).default(0),
  includeInTotal: z.boolean().default(true),
  group: z.string().trim().max(40).optional(),
});

export const gradingBandSchema = z
  .object({
    min: z.coerce.number().min(0, "Min must be >= 0").max(100, "Min must be <= 100"),
    max: z.coerce.number().min(0, "Max must be >= 0").max(100, "Max must be <= 100"),
    grade: z.string().trim().min(1, "Grade label is required").max(10),
  })
  .refine((b) => b.min <= b.max, { message: "Min must be less than or equal to Max", path: ["max"] });

export const resultTemplateColumnsSchema = z.object({
  showMaxMarksPerExam: z.boolean().default(DEFAULT_RESULT_COLUMNS.showMaxMarksPerExam),
  showSubjectTotal: z.boolean().default(DEFAULT_RESULT_COLUMNS.showSubjectTotal),
  showSubjectGrade: z.boolean().default(DEFAULT_RESULT_COLUMNS.showSubjectGrade),
  showGroupSubtotals: z.boolean().default(DEFAULT_RESULT_COLUMNS.showGroupSubtotals),
  showExamTotalsRow: z.boolean().default(DEFAULT_RESULT_COLUMNS.showExamTotalsRow),
  showExamPercentageRow: z.boolean().default(DEFAULT_RESULT_COLUMNS.showExamPercentageRow),
  showAttendance: z.boolean().default(DEFAULT_RESULT_COLUMNS.showAttendance),
  showPosition: z.boolean().default(DEFAULT_RESULT_COLUMNS.showPosition),
  showRemarks: z.boolean().default(DEFAULT_RESULT_COLUMNS.showRemarks),
});

export const resultTemplateRulesSchema = z.object({
  excludeGradeSubjectsFromTotal: z.boolean().default(DEFAULT_RESULT_RULES.excludeGradeSubjectsFromTotal),
  passPercentage: z.coerce.number().min(0).max(100).default(DEFAULT_RESULT_RULES.passPercentage),
  gradingScale: z
    .array(gradingBandSchema)
    .min(1, "At least one grade band is required")
    .default(() => GRADING_SCALE.map((b) => ({ ...b }))),
});

const examsArraySchema = z
  .array(resultTemplateExamSchema)
  .min(1, "Template must include at least one exam")
  .refine(
    (exams) => {
      const keys = exams.map((e) => e.key.trim().toLowerCase());
      return new Set(keys).size === keys.length;
    },
    { message: "Exam keys must be unique within a template", path: ["exams"] }
  );

export const createResultTemplateSchema = z
  .object({
    cloneFromId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid template id").optional(),
    name: z.string().trim().min(2, "Template name is required").max(80),
    code: z.string().trim().max(40).optional(),
    isDefault: z.boolean().default(false),
    exams: examsArraySchema.optional(),
    columns: resultTemplateColumnsSchema.default(() => ({ ...DEFAULT_RESULT_COLUMNS })),
    rules: resultTemplateRulesSchema.default(() => ({
      ...DEFAULT_RESULT_RULES,
      gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
    })),
  })
  .refine((data) => Boolean(data.cloneFromId) || Boolean(data.exams && data.exams.length > 0), {
    message: "Please add at least one exam",
    path: ["exams"],
  });

export const updateResultTemplateSchema = z.object({
  name: z.string().trim().min(2, "Template name is required").max(80).optional(),
  isDefault: z.boolean().optional(),
  exams: examsArraySchema.optional(),
  columns: resultTemplateColumnsSchema.optional(),
  rules: resultTemplateRulesSchema.optional(),
});

export type CreateResultTemplateInput = z.infer<typeof createResultTemplateSchema>;
export type UpdateResultTemplateInput = z.infer<typeof updateResultTemplateSchema>;
