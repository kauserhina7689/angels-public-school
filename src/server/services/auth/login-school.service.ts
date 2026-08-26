import { cookies } from "next/headers";
import { generateToken } from "@/server/utils/token";
import { LoginInput } from "@/server/validators/auth.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

const TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface AuthResult {
  role: "school" | "student";
  name: string;
}

export async function loginSchoolService(input: LoginInput): Promise<AuthResult> {
  const ADMIN_PHONENUMBER = Number(process.env.ADMIN_PHONENUMBER!);
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;
  const ADMIN_ID = process.env.ADMIN_ID!;
  const ADMIN_NAME = process.env.ADMIN_NAME!;

  if (input.mobileNumber !== ADMIN_PHONENUMBER) {
    throw new AppError("Mobile number does not exist", HttpStatus.BAD_REQUEST, [
      { field: "mobileNumber", message: "Invalid mobile number" },
    ]);
  }
  if (input.password !== ADMIN_PASSWORD) {
    throw new AppError("Password is incorrect", HttpStatus.BAD_REQUEST, [
      { field: "password", message: "Invalid password" },
    ]);
  }

  const token = generateToken({ _id: ADMIN_ID, number: ADMIN_PHONENUMBER, role: "school" });

  const cookieStore = await cookies();
  cookieStore.set("token", token, {
    httpOnly: true,
    sameSite: "strict",
    maxAge: TOKEN_COOKIE_MAX_AGE_SECONDS,
  });

  return { role: "school", name: ADMIN_NAME };
}
