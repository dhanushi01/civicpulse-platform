import { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { getValidatedQuery } from "../middleware/validate";
import * as notificationService from "../services/notificationQueryService";
import { paginationQuerySchema } from "../validation/schemas";

export const listNotifications = asyncHandler(async (request: Request, response: Response) => {
  const { page, limit } = getValidatedQuery(request, paginationQuerySchema);
  response.json(await notificationService.listNotifications(request.auth!.userId, page, limit));
});

export const markRead = asyncHandler(async (request: Request, response: Response) => {
  response.json({
    notification: await notificationService.markNotificationRead(
      request.auth!.userId, request.params.notificationId
    )
  });
});
