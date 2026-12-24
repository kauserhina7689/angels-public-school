import { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { AuthUser } from "@/server/http/auth";
import { AppError, HttpStatus } from "@/server/http/errors";

export type StaffRole = "admin" | "teacher" | "accountant";

export function requireRole(user: AuthUser, ...roles: StaffRole[]): void {
  if (!roles.includes(user.role as StaffRole)) {
    throw new AppError("You do not have permission to perform this action", HttpStatus.FORBIDDEN);
  }
}

/** Admins may access every class. Teachers may access only classes where they are assigned. */
export async function requireClassAccess(user: AuthUser, classId: string, sessionId?: string): Promise<void> {
  requireRole(user, "admin", "teacher");
  if (!Types.ObjectId.isValid(classId)) {
    throw new AppError("Invalid class id", HttpStatus.BAD_REQUEST);
  }
  if (user.role === "admin") return;

  const filter: Record<string, unknown> = { _id: classId, teacherIds: user._id };
  if (sessionId) filter.session = sessionId;
  const permitted = await ClassModel.exists(filter);
  if (!permitted) {
    throw new AppError("You are not assigned to this class", HttpStatus.FORBIDDEN);
  }
}
