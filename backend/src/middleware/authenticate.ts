import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { ApiError } from "../errors/ApiError";
import { User, UserRole } from "../models/User";

interface AccessPayload extends JwtPayload {
  sub: string;
  role: UserRole;
  type: "access";
}

export async function authenticate(request: Request, _response: Response, next: NextFunction) {
  const header = request.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    next(new ApiError(401, "Authentication is required."));
    return;
  }

  let payload: AccessPayload;
  try {
    payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET) as AccessPayload;
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, "Invalid or expired access token."));
    return;
  }
  if (payload.type !== "access" || !payload.sub || !payload.role) {
    next(new ApiError(401, "Invalid access token."));
    return;
  }
  try {
    const user = await User.findById(payload.sub).select("role status");
    if (!user || user.status !== "active" || user.role !== payload.role) {
      next(new ApiError(401, "Account is unavailable."));
      return;
    }
    request.auth = { userId: user.id, role: user.role };
    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...roles: UserRole[]) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.auth) {
      next(new ApiError(401, "Authentication is required."));
      return;
    }
    if (!roles.includes(request.auth.role)) {
      next(new ApiError(403, "You do not have permission to perform this action."));
      return;
    }
    next();
  };
}
