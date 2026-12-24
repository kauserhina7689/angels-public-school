import { Document, Model, Schema, model, models } from "mongoose";

export const STAFF_ROLES = ["admin", "teacher", "accountant"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export interface UserDocument extends Document {
  name: string;
  mobileNumber: number;
  passwordHash: string;
  role: StaffRole;
  isActive: boolean;
}

const UserSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    mobileNumber: { type: Number, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: STAFF_ROLES, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, isActive: 1 });

export const UserModel: Model<UserDocument> = models.User || model<UserDocument>("User", UserSchema);
