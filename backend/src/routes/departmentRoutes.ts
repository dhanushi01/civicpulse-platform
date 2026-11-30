import { Router } from "express";
import { z } from "zod";
import * as departmentController from "../controllers/departmentController";
import { authenticate, authorize } from "../middleware/authenticate";
import { validateBody, validateParams } from "../middleware/validate";
import { departmentSchema, departmentUpdateSchema } from "../validation/schemas";

const router = Router();
router.use(authenticate);
router.get("/", departmentController.listDepartments);
router.post("/", authorize("administrator"), validateBody(departmentSchema),
  departmentController.createDepartment);
router.patch("/:departmentId", authorize("administrator"),
  validateParams(z.object({ departmentId: z.string().regex(/^[a-f\d]{24}$/i) })),
  validateBody(departmentUpdateSchema), departmentController.updateDepartment);

export default router;
