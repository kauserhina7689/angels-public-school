import { z } from "zod";

export const rollNumberAssignmentSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  rollNumber: z.string().min(1, "Roll number is required"),
});

export const alignRollNumbersInputSchema = z
  .object({
    classId: z.string().min(1, "Class ID is required"),
    assignments: z
      .array(rollNumberAssignmentSchema)
      .min(1, "At least one student assignment is required"),
  })
  .superRefine((data, ctx) => {
    // Validate uniqueness of roll numbers
    const seenRolls = new Set<string>();
    const seenStudents = new Set<string>();

    data.assignments.forEach((a, idx) => {
      const cleanRoll = a.rollNumber.trim().toLowerCase();
      if (seenRolls.has(cleanRoll)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate roll number "${a.rollNumber}" found`,
          path: ["assignments", idx, "rollNumber"],
        });
      } else {
        seenRolls.add(cleanRoll);
      }

      if (seenStudents.has(a.studentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Student "${a.studentId}" is assigned multiple roll numbers`,
          path: ["assignments", idx, "studentId"],
        });
      } else {
        seenStudents.add(a.studentId);
      }
    });
  });

export type AlignRollNumbersInput = z.infer<typeof alignRollNumbersInputSchema>;
export type RollNumberAssignment = z.infer<typeof rollNumberAssignmentSchema>;
