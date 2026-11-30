import { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import * as departmentService from "../services/departmentService";

export const listDepartments = asyncHandler(async (_request: Request, response: Response) => {
  response.json({ departments: await departmentService.listDepartments() });
});

export const createDepartment = asyncHandler(async (request: Request, response: Response) => {
  const department = await departmentService.createDepartment(request.auth!.userId, request.body);
  response.status(201).json({ department });
});

export const updateDepartment = asyncHandler(async (request: Request, response: Response) => {
  const department = await departmentService.updateDepartment(
    request.auth!.userId, request.params.departmentId, request.body
  );
  response.json({ department });
});
