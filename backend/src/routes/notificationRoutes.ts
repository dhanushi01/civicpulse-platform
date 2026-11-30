import { Router } from "express";
import { z } from "zod";
import * as notificationController from "../controllers/notificationController";
import { authenticate } from "../middleware/authenticate";
import { validateParams, validateQuery } from "../middleware/validate";
import { paginationQuerySchema } from "../validation/schemas";

const router = Router();
router.use(authenticate);
router.get("/", validateQuery(paginationQuerySchema), notificationController.listNotifications);
router.patch("/:notificationId/read",
  validateParams(z.object({ notificationId: z.string().regex(/^[a-f\d]{24}$/i) })),
  notificationController.markRead);

export default router;
