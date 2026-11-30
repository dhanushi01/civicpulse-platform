import { Router } from "express";
import * as userController from "../controllers/userController";
import { authenticate, authorize } from "../middleware/authenticate";
import { validateBody, validateParams, validateQuery } from "../middleware/validate";
import { paginationQuerySchema, profileSchema, userRoleSchema, userStatusSchema } from "../validation/schemas";
import { z } from "zod";

const router = Router();
const userIdParams = validateParams(z.object({ userId: z.string().regex(/^[a-f\d]{24}$/i) }));

router.use(authenticate);
router.get("/me", userController.getProfile);
router.patch("/me", validateBody(profileSchema), userController.updateProfile);
router.get("/", authorize("administrator"), validateQuery(paginationQuerySchema), userController.listUsers);
router.patch("/:userId/status", authorize("administrator"), userIdParams,
  validateBody(userStatusSchema), userController.updateUserStatus);
router.patch("/:userId/role", authorize("administrator"), userIdParams,
  validateBody(userRoleSchema), userController.updateUserRole);

export default router;
