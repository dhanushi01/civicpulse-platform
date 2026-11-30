import { Router } from "express";
import { z } from "zod";
import * as reportController from "../controllers/reportController";
import { authenticate, authorize } from "../middleware/authenticate";
import { validateBody, validateParams, validateQuery } from "../middleware/validate";
import {
  adminStatusSchema, assignmentSchema, createReportSchema, duplicateReviewSchema,
  progressSchema, reportQuerySchema, reviewSchema, updateReportSchema
} from "../validation/schemas";

const router = Router();
const reportIdParam = validateParams(z.object({ reportId: z.string().regex(/^[a-f\d]{24}$/i) }));
const duplicateParams = validateParams(z.object({
  reportId: z.string().regex(/^[a-f\d]{24}$/i),
  duplicateId: z.string().regex(/^[a-f\d]{24}$/i)
}));

router.use(authenticate);
router.get("/", validateQuery(reportQuerySchema), reportController.listReports);
router.post("/", authorize("citizen"), validateBody(createReportSchema), reportController.createReport);
router.get("/:reportId", reportIdParam, reportController.getReport);
router.patch("/:reportId", authorize("citizen"), reportIdParam,
  validateBody(updateReportSchema), reportController.updateReport);
router.post("/:reportId/withdraw", authorize("citizen"), reportIdParam,
  reportController.requestWithdrawal);
router.post("/:reportId/review", authorize("administrator"), reportIdParam,
  validateBody(reviewSchema), reportController.reviewReport);
router.post("/:reportId/assign", authorize("administrator"), reportIdParam,
  validateBody(assignmentSchema), reportController.assignReport);
router.patch("/:reportId/progress", authorize("field_officer"), reportIdParam,
  validateBody(progressSchema), reportController.updateProgress);
router.patch("/:reportId/status", authorize("administrator"), reportIdParam,
  validateBody(adminStatusSchema), reportController.updateStatus);
router.post("/:reportId/duplicates/:duplicateId/review", authorize("administrator"), duplicateParams,
  validateBody(duplicateReviewSchema), reportController.reviewDuplicate);

export default router;
