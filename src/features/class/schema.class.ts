import { z } from "zod";

export const classFormSchema = z.object({
  class_name: z.string().min(2, "Please enter a valid class name (e.g. 10A)"),
  category: z.enum(["PrePrimary", "Standard"]),
  resultTemplateId: z.string().optional(),
  teacherIds: z.array(z.string()).max(2),
  _id: z.string(),
  subjects: z
    .array(
      z.object({
        name: z.string().min(1, "Subject name is required"),
        evaluationType: z.enum(["number", "grade"]),
        isOptional: z.boolean().default(false).optional(),
        examMaxMarks: z.record(z.string(), z.number().min(0)).optional(),
        _id: z.string().min(1, "Subject name is required"),
      })
    )
    .min(1, "Please add at least one subject to this class")
    .refine(
      (subjects) => {
        const names = subjects.map((s) => s.name.trim().toLowerCase());
        return new Set(names).size === names.length;
      },
      { message: "Subject names must be unique", path: ["subjects"] }
    ),
});

export type ClassFormData = z.infer<typeof classFormSchema>;
