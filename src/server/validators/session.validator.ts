import { z } from "zod";

export const createSessionSchema = z
  .object({
    name: z.string().regex(/^\d{4}-\d{2}$/, "Format must be YYYY-YY (e.g. 2025-26)"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
  })
  .refine(
    (data) => new Date(data.endDate).getTime() > new Date(data.startDate).getTime(),
    { message: "End date must be after start date", path: ["endDate"] }
  );

export const updateSessionSchema = createSessionSchema;

export const setCurrentSessionSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
