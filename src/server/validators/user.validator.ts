import { z } from "zod";

export const staffRoleSchema = z.enum(["admin", "teacher", "accountant"]);

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  mobileNumber: z.number().int().min(1000000000).max(999999999999999),
  password: z.string().min(8).max(128),
  role: staffRoleSchema,
});

export const updateUserSchema = createUserSchema.partial().extend({ isActive: z.boolean().optional() });
export type CreateUserInput = z.infer<typeof createUserSchema>;
