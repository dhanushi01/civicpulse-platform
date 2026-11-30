import { Router } from "express";
import { z } from "zod";
import * as auditController from "../controllers/auditController";
import { authenticate, authorize } from "../middleware/authenticate";
import { validateQuery } from "../middleware/validate";

const router = Router();
router.use(authenticate, authorize("administrator"));
router.get("/", validateQuery(z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  entityType: z.string().max(80).optional(),
  entityId: z.string().regex(/^[a-f\d]{24}$/i).optional()
})), auditController.listAuditLogs);
export default router;
