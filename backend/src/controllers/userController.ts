import { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { paginationResult } from "../middleware/pagination";
import { getValidatedQuery } from "../middleware/validate";
import * as userService from "../services/userService";
import { paginationQuerySchema } from "../validation/schemas";

export const getProfile = asyncHandler(async (request: Request, response: Response) => {
  response.json({ user: await userService.getProfile(request.auth!.userId) });
});

export const updateProfile = asyncHandler(async (request: Request, response: Response) => {
  response.json({ user: await userService.updateProfile(request.auth!.userId, request.body) });
});

export const listUsers = asyncHandler(async (request: Request, response: Response) => {
  const { page, limit } = getValidatedQuery(request, paginationQuerySchema);
  const { users, total } = await userService.listUsers(page, limit);
  response.json({ users, pagination: paginationResult(page, limit, total) });
});

export const updateUserStatus = asyncHandler(async (request: Request, response: Response) => {
  const user = await userService.updateUserStatus(request.auth!.userId, request.params.userId, request.body.status);
  response.json({ user });
});

export const updateUserRole = asyncHandler(async (request: Request, response: Response) => {
  const user = await userService.updateUserRole(request.auth!.userId, request.params.userId, request.body.role);
  response.json({ user });
});
