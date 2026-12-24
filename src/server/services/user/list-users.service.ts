import { UserModel } from "@/server/DB/models/User";

export async function listUsersService() {
  const users = await UserModel.find().select("name mobileNumber role isActive").sort({ name: 1 }).lean();
  return users.map((user) => ({ ...user, _id: user._id.toString() }));
}
