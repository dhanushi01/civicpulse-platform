import { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { getValidatedQuery } from "../middleware/validate";
import * as analyticsService from "../services/analyticsService";
import { analyticsQuerySchema, trendQuerySchema } from "../validation/schemas";

export const dashboard = asyncHandler(async (request: Request, response: Response) => {
  const { from, to } = getValidatedQuery(request, analyticsQuerySchema);
  response.json(await analyticsService.getDashboardAnalytics(from, to));
});

export const trends = asyncHandler(async (request: Request, response: Response) => {
  const { from, to } = getValidatedQuery(request, trendQuerySchema);
  response.json({ trends: await analyticsService.getReportTrends(from, to) });
});
