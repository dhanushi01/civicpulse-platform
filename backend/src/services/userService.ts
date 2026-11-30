import bcrypt from "bcryptjs";
import { ApiError } from "../errors/ApiError";
import { RefreshToken } from "../models/RefreshToken";
import { User, UserRole } from "../models/User";
import { recordAudit } from "./auditService";

export async function getProfile(userId: string) {
  const user = await User.findById(userId).select("name email role status createdAt");
  if (!user) throw new ApiError(404, "User not found.");
  return user;
}

export async function updateProfile(userId: string, input: { name?: string; password?: string }) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new ApiError(404, "User not found.");
  if (input.name) user.name = input.name;
  if (input.password) {
    user.passwordHash = await bcrypt.hash(input.password, 12);
  }
  await user.save();
  if (input.password) {
    await RefreshToken.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
  await recordAudit(userId, "user.profile_updated", "user", userId, {
    passwordChanged: Boolean(input.password)
  });
  return getProfile(userId);
}

export async function listUsers(page: number, limit: number) {
  const [users, total] = await Promise.all([
    User.find().select("name email role status createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments()
  ]);
  return { users, total };
}

export async function updateUserStatus(actorId: string, userId: string, status: "active" | "inactive") {
  const user = await User.findByIdAndUpdate(userId, { status }, { new: true }).select("name email role status");
  if (!user) throw new ApiError(404, "User not found.");
  if (status === "inactive") {
    await RefreshToken.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
  await recordAudit(actorId, "user.status_changed", "user", userId, { status });
  return user;
}

export async function updateUserRole(actorId: string, userId: string, role: UserRole) {
  const user = await User.findByIdAndUpdate(userId, { role }, { new: true }).select("name email role status");
  if (!user) throw new ApiError(404, "User not found.");
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await recordAudit(actorId, "user.role_changed", "user", userId, { role });
  return user;
}
