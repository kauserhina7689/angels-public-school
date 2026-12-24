import { cookies } from "next/headers";
import { generateToken } from "@/server/utils/token";
import { LoginInput } from "@/server/validators/auth.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import bcrypt from "bcryptjs";
import { UserModel } from "@/server/DB/models/User";
import { connectDB } from "@/server/DB";

const TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface AuthResult {
  role: "admin" | "teacher" | "accountant" | "student";
  name: string;
}

export async function loginSchoolService(input: LoginInput): Promise<AuthResult> {
  await connectDB();
  const user = await UserModel.findOne({ mobileNumber: input.mobileNumber }).select("+passwordHash");
  if (user) {
    if (!user.isActive || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError("Invalid mobile number or password", HttpStatus.BAD_REQUEST);
    }
    const token = generateToken({ _id: user._id.toString(), number: user.mobileNumber, role: user.role });
    const cookieStore = await cookies();
    cookieStore.set("token", token, { httpOnly: true, sameSite: "strict", maxAge: TOKEN_COOKIE_MAX_AGE_SECONDS });
    return { role: user.role, name: user.name };
  }

  throw new AppError("Invalid mobile number or password", HttpStatus.BAD_REQUEST);
}
