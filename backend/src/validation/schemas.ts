import { z } from "zod";
import { REPORT_CATEGORIES } from "../models/Department";
import { REPORT_STATUSES } from "../models/Report";
import { USER_ROLES } from "../models/User";

const imageUrl = z.string().url().max(2048).refine((value) => value.startsWith("https://"), {
  message: "Image URLs must use HTTPS."
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  password: z.string().min(12).max(128).optional()
}).refine((value) => Object.keys(value).length > 0);

export const createReportSchema = z.object({
  category: z.enum(REPORT_CATEGORIES),
  description: z.string().trim().min(10).max(5000),
  imageUrls: z.array(imageUrl).max(8).optional(),
  coordinates: z.tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90)
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]).optional()
});

export const updateReportSchema = z.object({
  category: z.enum(REPORT_CATEGORIES).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  imageUrls: z.array(imageUrl).max(8).optional(),
  coordinates: z.tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90)
  ]).optional()
}).refine((value) => Object.keys(value).length > 0);

export const reviewSchema = z.object({
  decision: z.enum(["under_review", "rejected"]),
  note: z.string().trim().max(2000).optional()
});

export const assignmentSchema = z.object({
  departmentId: z.string().regex(/^[a-f\d]{24}$/i),
  officerId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional()
});

export const progressSchema = z.object({
  status: z.enum(["in_progress", "resolved"]),
  notes: z.string().trim().max(5000).optional()
});

export const adminStatusSchema = z.object({
  status: z.enum(["closed", "in_progress", "rejected"]),
  note: z.string().trim().max(2000).optional()
});

export const duplicateReviewSchema = z.object({
  associate: z.boolean()
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  categories: z.array(z.enum(REPORT_CATEGORIES)).min(1)
});

export const departmentUpdateSchema = departmentSchema.partial().extend({
  active: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

export const userStatusSchema = z.object({
  status: z.enum(["active", "inactive"])
});

export const userRoleSchema = z.object({
  role: z.enum(USER_ROLES)
});

export const reportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["createdAt", "updatedAt", "priority", "status"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  category: z.enum(REPORT_CATEGORIES).optional(),
  status: z.enum(REPORT_STATUSES).optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  department: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  assignedOfficer: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  withdrawalRequested: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  search: z.string().trim().min(1).max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  radiusMeters: z.coerce.number().positive().max(50000).optional()
}).refine((value) => (value.longitude === undefined) === (value.latitude === undefined), {
  message: "Longitude and latitude must be supplied together."
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "The start date must be before the end date."
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const analyticsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "The start date must be before the end date."
});

export const trendQuerySchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date()
}).refine((value) => value.from <= value.to, {
  message: "The start date must be before the end date."
});
