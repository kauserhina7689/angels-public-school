import { z } from "zod";

export const assignmentFileSchema = z.object({
  image_public_id: z.string(),
  image_url: z.string(),
});

export const subjectAssignmentSchema = z.object({
  title: z.string().min(3, "Enter a proper assignment title").max(100, "Title too long"),
  description: z.string().min(3, "Enter a proper assignment description").max(500, "Description too long"),
  subject: z.string().min(1, "Please select a subject"),
  file: assignmentFileSchema,
});

export const createAssignmentSchema = z.object({
  class_id: z.string().min(1, "Please select a class"),
  assignments: z.array(subjectAssignmentSchema).min(1, "Please add at least one subject"),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
