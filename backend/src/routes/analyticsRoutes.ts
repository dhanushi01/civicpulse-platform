import { Router } from "express";
import * as analyticsController from "../controllers/analyticsController";
import { authenticate, authorize } from "../middleware/authenticate";
import { validateQuery } from "../middleware/validate";
import { analyticsQuerySchema, trendQuerySchema } from "../validation/schemas";

const router = Router();
router.use(authenticate, authorize("administrator"));
router.get("/dashboard", validateQuery(analyticsQuerySchema), analyticsController.dashboard);
router.get("/trends", validateQuery(trendQuerySchema), analyticsController.trends);
export default router;
