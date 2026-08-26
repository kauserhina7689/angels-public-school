import { z } from "zod";

export const holidayInputSchema = z.object({
  date: z.string().min(1, "Please select a date"),
  title: z.string().min(3, "Title must be at least 3 characters").max(100, "Title too long"),
  description: z.string().max(300, "Description too long").optional().default(""),
  duration: z.number().min(1, "Holiday must be at least 1 day"),
});

export type HolidayInput = z.infer<typeof holidayInputSchema>;
