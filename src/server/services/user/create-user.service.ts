import bcrypt from "bcryptjs";
import { UserModel } from "@/server/DB/models/User";
import { CreateUserInput } from "@/server/validators/user.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function createUserService(input: CreateUserInput) {
  const exists = await UserModel.exists({ mobileNumber: input.mobileNumber });
  if (exists) throw new AppError("A user with this mobile number already exists", HttpStatus.CONFLICT);
  const user = await UserModel.create({ ...input, passwordHash: await bcrypt.hash(input.password, 12) });
  return { _id: user._id.toString(), name: user.name, mobileNumber: user.mobileNumber, role: user.role, isActive: user.isActive };
}
