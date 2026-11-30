import { CookieOptions, Request, Response } from "express";
import { env } from "../config/env";
import { ApiError } from "../errors/ApiError";
import { asyncHandler } from "../middleware/asyncHandler";
import * as authService from "../services/authService";

const refreshCookie = "civicpulse_refresh";
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: `${env.API_BASE_URL}/auth`,
  maxAge: env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
};

function respondWithTokens(response: Response, result: {
  accessToken: string; refreshToken: string; user: unknown;
}) {
  response.cookie(refreshCookie, result.refreshToken, cookieOptions);
  response.status(200).json({ user: result.user, accessToken: result.accessToken });
}

export const register = asyncHandler(async (request, response) => {
  const result = await authService.register(request.body);
  response.status(201);
  respondWithTokens(response, result);
});

export const login = asyncHandler(async (request, response) => {
  respondWithTokens(response, await authService.login(request.body.email, request.body.password));
});

export const refresh = asyncHandler(async (request, response) => {
  const token = request.cookies?.[refreshCookie];
  if (!token) throw new ApiError(401, "Refresh token is required.");
  respondWithTokens(response, await authService.refresh(token));
});

export const logout = asyncHandler(async (request: Request, response: Response) => {
  await authService.logout(request.cookies?.[refreshCookie]);
  response.clearCookie(refreshCookie, cookieOptions);
  response.status(204).end();
});
