import { z } from "zod";
import { bloodGroups } from "@/lib/utils";

export const studentFormSchema = z.object({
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
  _id: z.string().min(1, "Id is required"),
  file: z.union([
    z
      .custom<File>((val) => val instanceof File, { message: "Please upload a valid image file" })
      .refine((file) => file.size <= 100 * 1024 * 1024, { message: "Max size exceeded (100MB limit)" }),
    z.object({
      image_public_id: z.string().min(1, "Image public ID cannot be empty"),
      image_url: z
        .string()
        .url("Please provide a valid image URL")
        .refine((url) => /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url), {
          message: "Only image URLs are allowed (jpg, jpeg, png, gif, webp, svg)",
        }),
    }),
  ]),
});

export type StudentFormData = z.infer<typeof studentFormSchema>;
