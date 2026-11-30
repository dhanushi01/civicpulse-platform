import { Router } from "express";
import { env } from "../config/env";
import authRoutes from "./authRoutes";
import userRoutes from "./userRoutes";
import reportRoutes from "./reportRoutes";
import departmentRoutes from "./departmentRoutes";
import notificationRoutes from "./notificationRoutes";
import analyticsRoutes from "./analyticsRoutes";
import auditRoutes from "./auditRoutes";

const router = Router();
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/reports", reportRoutes);
router.use("/departments", departmentRoutes);
router.use("/notifications", notificationRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/audit", auditRoutes);

export const apiRouter = Router();
apiRouter.use(env.API_BASE_URL, router);
