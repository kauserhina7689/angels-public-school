import { z } from "zod";

export const subjectInputSchema = z.object({
  name: z.string().min(1, "Subject name is required"),
  evaluationType: z.enum(["number", "grade"]).default("number"),
  isOptional: z.boolean().default(false).optional(),
  examMaxMarks: z.record(z.string(), z.coerce.number().min(0, "Max marks cannot be negative")).optional(),
  _id: z.string().min(1, "Subject name is required"),
});

export const classInputSchema = z.object({
  class_name: z.string().min(2, "Please enter a valid class name (e.g. 10A)"),
  category: z.enum(["PrePrimary", "Standard"]).default("Standard"),
  resultTemplateId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid result template id")
    .optional()
    .or(z.literal("")),
  teacherIds: z.array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid teacher id")).max(2, "A class can have at most two teachers").default([])
    .refine((ids) => new Set(ids).size === ids.length, "Teachers must be unique"),
  subjects: z
    .array(subjectInputSchema)
    .min(1, "Please add at least one subject to this class")
    .refine(
      (subjects) => {
        const names = subjects.map((s) => s.name.trim().toLowerCase());
        return new Set(names).size === names.length;
      },
      { message: "Subject names must be unique", path: ["subjects"] }
    ),
});

export type ClassInput = z.infer<typeof classInputSchema>;
