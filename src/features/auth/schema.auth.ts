import { z } from "zod";

export const loginFormSchema = z.object({
  mobileNumber: z
    .number({
      required_error: "Mobile number is required",
      invalid_type_error: "Mobile number must be a number",
    })
    .min(1000000000, "Mobile number must be 10 digits")
    .max(999999999999999, "Invalid mobile number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  userType: z.enum(["school", "student"], {
    required_error: "Please select user type",
  }),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
