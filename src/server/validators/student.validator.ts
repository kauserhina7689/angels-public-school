import { z } from "zod";
import { bloodGroups } from "@/lib/utils";

export const studentInputSchema = z.object({
  name: z.string().min(1, "Name is required"),
  fatherName: z.string().min(1, "Father's name is required"),
  motherName: z.string().min(1, "Mother's name is required"),
  address: z.string().min(1, "Address is required"),
  mobileNumber: z.coerce
    .number()
    .int()
    .refine((val) => /^\d{10}$/.test(val.toString()), { message: "Mobile number must be 10 digits" }),
  adhaarNumber: z.coerce
    .number()
    .refine((val) => /^\d{12}$/.test(val.toString()), { message: "Aadhaar number must be 12 digits" }),
  serialNumber: z.coerce.number().int().min(1, "Serial number is required"),
  class_id: z.string().min(1, "Class is required"),
  rollnumber: z.coerce.number().int().min(1, "Roll number is required"),
  dob: z.string().min(1, "Date of birth is required"),
  bloodGroup: z.enum(bloodGroups, { errorMap: () => ({ message: "Invalid blood group" }) }),
});

export type StudentInput = z.infer<typeof studentInputSchema>;

export const updateStudentInputSchema = studentInputSchema.extend({
  oldClassId: z.string().min(1),
});

export type UpdateStudentInput = z.infer<typeof updateStudentInputSchema>;
