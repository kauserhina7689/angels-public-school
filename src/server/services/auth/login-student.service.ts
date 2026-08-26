import { cookies } from "next/headers";
import { StudentModel } from "@/server/DB/models/student";
import { verifyPassword } from "@/server/utils/password";
import { generateToken } from "@/server/utils/token";
import { LoginInput } from "@/server/validators/auth.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { AuthResult } from "./login-school.service";

const TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function loginStudentService(input: LoginInput): Promise<AuthResult> {
  const student = await StudentModel.findOne({ mobileNumber: input.mobileNumber });
  if (!student) {
    throw new AppError("Mobile number does not exist", HttpStatus.BAD_REQUEST, [
      { field: "mobileNumber", message: "Mobile number does not exist" },
    ]);
  }

  const isPasswordCorrect = await verifyPassword(input.password, student.password);
  if (!isPasswordCorrect) {
    throw new AppError("Password is incorrect", HttpStatus.BAD_REQUEST, [
      { field: "password", message: "Password is incorrect" },
    ]);
  }

  const token = generateToken({
    _id: String(student._id),
    number: student.mobileNumber,
    role: "student",
  });

  const cookieStore = await cookies();
  cookieStore.set("token", token, {
    httpOnly: true,
    sameSite: "strict",
    maxAge: TOKEN_COOKIE_MAX_AGE_SECONDS,
  });

  return { role: "student", name: student.name };
}
