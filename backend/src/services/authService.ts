import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { ApiError } from "../errors/ApiError";
import { RefreshToken } from "../models/RefreshToken";
import { User, UserRole } from "../models/User";
import { UserDocument } from "../models/User";
import { recordAudit } from "./auditService";

const refreshExpiryMs = env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

function createAccessToken(userId: string, role: UserRole) {
  return jwt.sign({ role, type: "access" }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"]
  });
}

async function createRefreshToken(userId: string, role: UserRole) {
  const token = jwt.sign({ role, type: "refresh" }, env.JWT_REFRESH_SECRET, {
    subject: userId,
    expiresIn: `${env.REFRESH_TOKEN_DAYS}d`
  });
  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + refreshExpiryMs)
  });
  return token;
}

async function issueTokens(userId: string, role: UserRole) {
  return {
    accessToken: createAccessToken(userId, role),
    refreshToken: await createRefreshToken(userId, role)
  };
}

export async function register(input: { name: string; email: string; password: string }) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ ...input, email: input.email.toLowerCase(), passwordHash, role: "citizen" });
  const tokens = await issueTokens(user.id, user.role);
  await recordAudit(user.id, "user.registered", "user", user.id);
  return { user: publicUser(user), ...tokens };
}

export async function login(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }
  if (user.status !== "active") {
    throw new ApiError(403, "This account is inactive.");
  }
  return { user: publicUser(user), ...await issueTokens(user.id, user.role) };
}

export async function refresh(rawToken: string) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token.");
  }
  if (payload.type !== "refresh" || typeof payload.sub !== "string") {
    throw new ApiError(401, "Invalid refresh token.");
  }
  const stored = await RefreshToken.findOneAndUpdate({
    tokenHash: hashToken(rawToken),
    user: payload.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  }, { $set: { revokedAt: new Date() } }, { new: true });
  if (!stored) {
    throw new ApiError(401, "Refresh token has already been used or revoked.");
  }
  const user = await User.findById(payload.sub);
  if (!user || user.status !== "active") {
    throw new ApiError(401, "Account is unavailable.");
  }
  const tokens = await issueTokens(user.id, user.role);
  return { user: publicUser(user), ...tokens };
}

export async function logout(rawToken: string | undefined) {
  if (!rawToken) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

function publicUser(user: UserDocument) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role, status: user.status };
}
