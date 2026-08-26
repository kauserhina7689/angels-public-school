import { z } from "zod";

export const holidayFormSchema = z.object({
  _id: z.string(),
  date: z.string().min(1, "Please select a date"),
  title: z.string().min(3, "Title must be at least 3 characters").max(100, "Title too long"),
  description: z.string().max(300, "Description too long"),
  duration: z.number().min(1, "Holiday must be at least 1 day"),
});

export type HolidayFormData = z.infer<typeof holidayFormSchema>;
