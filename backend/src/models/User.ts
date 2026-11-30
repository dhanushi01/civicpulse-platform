import { HydratedDocument, Schema, model } from "mongoose";

export const USER_ROLES = ["citizen", "field_officer", "administrator"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = "active" | "inactive";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: "citizen", required: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", required: true }
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);
