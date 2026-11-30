import { Request, Response } from "express";
import { z } from "zod";
import { AuditLog } from "../models/AuditLog";
import { asyncHandler } from "../middleware/asyncHandler";
import { getValidatedQuery } from "../middleware/validate";

const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  entityType: z.string().max(80).optional(),
  entityId: z.string().regex(/^[a-f\d]{24}$/i).optional()
});

export const listAuditLogs = asyncHandler(async (request: Request, response: Response) => {
  const { page, limit, entityType, entityId } = getValidatedQuery(request, auditQuerySchema);
  const filter = {
    ...(entityType ? { entityType } : {}),
    ...(entityId ? { entityId } : {})
  };
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).populate("actor", "name email").sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit),
    AuditLog.countDocuments(filter)
  ]);
  response.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});
