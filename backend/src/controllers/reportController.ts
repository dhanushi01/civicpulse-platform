import { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import { getValidatedQuery } from "../middleware/validate";
import * as reportService from "../services/reportService";
import { reportQuerySchema } from "../validation/schemas";

function actor(request: Request) {
  return request.auth!;
}

export const createReport = asyncHandler(async (request: Request, response: Response) => {
  const report = await reportService.createReport(actor(request), request.body);
  response.status(201).json({ report });
});

export const listReports = asyncHandler(async (request: Request, response: Response) => {
  response.json(await reportService.listReports(actor(request), getValidatedQuery(request, reportQuerySchema)));
});

export const getReport = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.getReport(actor(request), request.params.reportId) });
});

export const updateReport = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.updateCitizenReport(actor(request), request.params.reportId, request.body) });
});

export const requestWithdrawal = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.requestWithdrawal(actor(request), request.params.reportId) });
});

export const reviewReport = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.reviewReport(actor(request), request.params.reportId, request.body) });
});

export const assignReport = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.assignReport(actor(request), request.params.reportId, request.body) });
});

export const updateProgress = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.updateProgress(actor(request), request.params.reportId, request.body) });
});

export const updateStatus = asyncHandler(async (request: Request, response: Response) => {
  response.json({ report: await reportService.adminSetStatus(actor(request), request.params.reportId, request.body) });
});

export const reviewDuplicate = asyncHandler(async (request: Request, response: Response) => {
  response.json({
    report: await reportService.reviewDuplicate(
      actor(request), request.params.reportId, request.params.duplicateId, request.body.associate
    )
  });
});
