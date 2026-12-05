import bcrypt from "bcryptjs";
import { UserModel } from "@/server/DB/models/User";
import { AppError, HttpStatus } from "@/server/http/errors";
import { z } from "zod";
import { updateUserSchema } from "@/server/validators/user.validator";

export const updateUserService = async (id: string, input: z.infer<typeof updateUserSchema>) => {
  const user = await UserModel.findById(id);
  if (!user) {
    throw new AppError("User not found", HttpStatus.NOT_FOUND);
  }

  if (input.mobileNumber && input.mobileNumber !== user.mobileNumber) {
    const existingUser = await UserModel.findOne({ mobileNumber: input.mobileNumber });
    if (existingUser) {
      throw new AppError("Mobile number is already registered", HttpStatus.CONFLICT);
    }
  }

  const updateData: Record<string, unknown> = { ...input };
  if (input.password) {
    updateData.passwordHash = await bcrypt.hash(input.password, 12);
    delete updateData.password;
  }

  Object.assign(user, updateData);
  await user.save();
  
  return { _id: user._id.toString(), name: user.name, mobileNumber: user.mobileNumber, role: user.role, isActive: user.isActive };
};
