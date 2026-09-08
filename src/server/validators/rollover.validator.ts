import { z } from "zod";

export const copyClassesInputSchema = z.object({
  sourceSessionId: z.string().min(1, "Source session ID is required"),
  targetSessionId: z.string().min(1, "Target session ID is required"),
  classIds: z.array(z.string()).optional(),
});

export type CopyClassesInput = z.infer<typeof copyClassesInputSchema>;

export const promotionActionEnum = z.enum([
  "promote",
  "repeat",
  "jump",
  "passed_out",
  "left_school",
]);

export type PromotionAction = z.infer<typeof promotionActionEnum>;

export const studentPromotionItemSchema = z
  .object({
    studentId: z.string().min(1, "Student ID is required"),
    action: promotionActionEnum,
    targetClassId: z.string().optional(),
    newRollNumber: z.string().optional(),
    remarks: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (["promote", "repeat", "jump"].includes(val.action)) {
      if (!val.targetClassId || val.targetClassId.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Target class is required for enrolled students",
          path: ["targetClassId"],
        });
      }
      if (!val.newRollNumber || val.newRollNumber.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Roll number is required for enrolled students",
          path: ["newRollNumber"],
        });
      }
    }
  });

export type StudentPromotionItem = z.infer<typeof studentPromotionItemSchema>;

export const promoteStudentsInputSchema = z
  .object({
    sourceSessionId: z.string().min(1, "Source session ID is required"),
    targetSessionId: z.string().min(1, "Target session ID is required"),
    sourceClassId: z.string().min(1, "Source class ID is required"),
    promotions: z
      .array(studentPromotionItemSchema)
      .min(1, "At least one student promotion record is required"),
  })
  .superRefine((data, ctx) => {
    // Validate uniqueness of (targetClassId, newRollNumber) among enrolled students
    const rollMap = new Map<string, string>();
    data.promotions.forEach((p, idx) => {
      if (["promote", "repeat", "jump"].includes(p.action) && p.targetClassId && p.newRollNumber) {
        const key = `${p.targetClassId}::${p.newRollNumber.trim()}`;
        if (rollMap.has(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Duplicate roll number "${p.newRollNumber}" assigned to multiple students in the same target class`,
            path: ["promotions", idx, "newRollNumber"],
          });
        } else {
          rollMap.set(key, p.studentId);
        }
      }
    });
  });

export type PromoteStudentsInput = z.infer<typeof promoteStudentsInputSchema>;
