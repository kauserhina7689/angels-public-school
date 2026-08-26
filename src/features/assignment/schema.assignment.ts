import { z } from "zod";

export const subjectAssignmentSchema = z.object({
  title: z.string().min(3, "Enter a proper assignment title").max(100, "Title too long"),
  description: z.string().min(3, "Enter a proper assignment description").max(500, "Description too long"),
  file: z.union([
    z.object({
      image_public_id: z.string(),
      image_url: z.string(),
      name: z.string(),
      size: z.number(),
    }),
    z.object({
      image_public_id: z.string().min(1, "Image public ID cannot be empty"),
      image_url: z.string().url("Please provide a valid image URL"),
      name: z.string().min(1, "File name is required"),
      size: z.number().min(1, "File size must be greater than zero"),
    }),
  ]),
  subject: z.string().min(1, "Please select a subject"),
});

export const assignmentFormSchema = z.object({
  class_id: z.string().min(1, "Please select a class"),
  assignments: z.array(subjectAssignmentSchema).min(1, "Please add at least one subject"),
});

export type AssignmentFormData = z.infer<typeof assignmentFormSchema>;
