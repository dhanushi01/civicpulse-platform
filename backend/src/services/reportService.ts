import crypto from "node:crypto";
import { FilterQuery, Types } from "mongoose";
import { ApiError } from "../errors/ApiError";
import { Department } from "../models/Department";
import { IReport, Report, ReportPriority, ReportSeverity, ReportStatus } from "../models/Report";
import { User } from "../models/User";
import { paginationResult } from "../middleware/pagination";
import { recordAudit } from "./auditService";
import { notifyUser } from "./notificationService";
import { canTransitionReport } from "./reportWorkflow";

type Actor = { userId: string; role: "citizen" | "field_officer" | "administrator" };
type CreateReportInput = {
  category: IReport["category"];
  description: string;
  imageUrls?: string[];
  coordinates: [number, number];
  severity?: ReportSeverity;
};

const populateFields = [
  { path: "reporter", select: "name email" },
  { path: "department", select: "name" },
  { path: "assignedOfficer", select: "name email" },
  { path: "duplicateOf", select: "reference status" },
  { path: "possibleDuplicates", select: "reference category status location createdAt" }
];

export async function createReport(actor: Actor, input: CreateReportInput) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const candidates = await findPotentialDuplicates(input.category, input.coordinates, since);

  const report = await Report.create({
    reference: `CP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    reporter: actor.userId,
    category: input.category,
    description: input.description,
    imageUrls: input.imageUrls ?? [],
    location: { type: "Point", coordinates: input.coordinates },
    severity: input.severity ?? "medium",
    priority: "medium",
    status: "submitted",
    statusHistory: [{ status: "submitted", actor: actor.userId, note: "Report submitted." }],
    possibleDuplicates: candidates.map((candidate) => candidate._id)
  });
  await recordAudit(actor.userId, "report.created", "report", report.id, {
    reference: report.reference,
    possibleDuplicateCount: candidates.length
  });
  await notifyUser(actor.userId, "Report submitted", `Your report ${report.reference} was submitted.`, report.id);
  return Report.findById(report.id).populate(populateFields);
}

export async function listReports(
  actor: Actor,
  options: {
    page: number; limit: number; sortBy: "createdAt" | "updatedAt" | "priority" | "status";
    order: "asc" | "desc"; category?: string; status?: string; priority?: string;
    department?: string; assignedOfficer?: string; search?: string;
    withdrawalRequested?: boolean;
    from?: Date; to?: Date; longitude?: number; latitude?: number; radiusMeters?: number;
  }
) {
  const filter: FilterQuery<IReport> = {};
  if (actor.role === "citizen") filter.reporter = actor.userId;
  if (actor.role === "field_officer") filter.assignedOfficer = actor.userId;
  if (options.category) filter.category = options.category;
  if (options.status) filter.status = options.status;
  if (options.priority) filter.priority = options.priority;
  if (options.department) filter.department = options.department;
  if (options.assignedOfficer) filter.assignedOfficer = options.assignedOfficer;
  if (options.withdrawalRequested !== undefined) filter.withdrawalRequested = options.withdrawalRequested;
  if (options.from || options.to) {
    filter.createdAt = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {})
    } as never;
  }
  if (options.search) filter.$text = { $search: options.search };
  if (options.longitude !== undefined && options.latitude !== undefined) {
    filter.location = {
      $geoWithin: {
        $centerSphere: [
          [options.longitude, options.latitude],
          (options.radiusMeters ?? 1000) / 6378100
        ]
      }
    } as never;
  }
  const sort = { [options.sortBy]: options.order === "asc" ? 1 : -1 } as Record<string, 1 | -1>;
  const [reports, total] = await Promise.all([
    Report.find(filter).populate(populateFields).sort(sort).skip((options.page - 1) * options.limit).limit(options.limit),
    Report.countDocuments(filter)
  ]);
  return { reports, pagination: paginationResult(options.page, options.limit, total) };
}

export async function getReport(actor: Actor, reportId: string) {
  const report = await Report.findById(reportId).populate(populateFields);
  if (!report) throw new ApiError(404, "Report not found.");
  assertCanView(actor, report);
  return report;
}

export async function updateCitizenReport(actor: Actor, reportId: string, input: {
  description?: string; category?: IReport["category"]; imageUrls?: string[];
  coordinates?: [number, number];
}) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, "Report not found.");
  if (report.reporter.toString() !== actor.userId || actor.role !== "citizen") {
    throw new ApiError(403, "You may only edit your own reports.");
  }
  if (report.status !== "submitted") {
    throw new ApiError(409, "Reports can only be edited while submitted.");
  }
  if (input.description !== undefined) report.description = input.description;
  if (input.category !== undefined) report.category = input.category;
  if (input.imageUrls !== undefined) report.imageUrls = input.imageUrls;
  if (input.coordinates !== undefined) {
    report.location = { type: "Point", coordinates: input.coordinates };
  }
  if (input.category !== undefined || input.coordinates !== undefined) {
    report.possibleDuplicates = await findPotentialDuplicates(
      report.category,
      report.location.coordinates,
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      report.id
    );
  }
  await report.save();
  await recordAudit(actor.userId, "report.updated", "report", report.id);
  return Report.findById(report.id).populate(populateFields);
}

export async function requestWithdrawal(actor: Actor, reportId: string) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, "Report not found.");
  if (actor.role !== "citizen" || report.reporter.toString() !== actor.userId) {
    throw new ApiError(403, "You may only request withdrawal of your own reports.");
  }
  if (["resolved", "rejected", "closed"].includes(report.status)) {
    throw new ApiError(409, "This report can no longer be withdrawn.");
  }
  report.withdrawalRequested = true;
  await report.save();
  await recordAudit(actor.userId, "report.withdrawal_requested", "report", report.id);
  const administrators = await User.find({ role: "administrator", status: "active" }).select("_id");
  await Promise.all(administrators.map((administrator) =>
    notifyUser(administrator.id, "Withdrawal requested",
      `A citizen requested withdrawal of report ${report.reference}.`, report.id)
  ));
  return report;
}

export async function reviewReport(actor: Actor, reportId: string, input: {
  decision: "under_review" | "rejected"; note?: string;
}) {
  const report = await findReport(reportId);
  if (!canTransitionReport(report.status, input.decision, "administrator")) {
    throw new ApiError(409, "The report cannot be reviewed in its current state.");
  }
  await changeStatus(report, actor.userId, input.decision, input.note);
  return report;
}

export async function assignReport(actor: Actor, reportId: string, input: {
  departmentId: string; officerId?: string; priority?: ReportPriority; severity?: ReportSeverity;
}) {
  const report = await findReport(reportId);
  if (!canTransitionReport(report.status, "assigned", "administrator")) {
    throw new ApiError(409, "This report cannot be assigned in its current state.");
  }
  const department = await Department.findById(input.departmentId);
  if (!department || !department.active) throw new ApiError(404, "Active department not found.");
  if (!department.categories.includes(report.category)) {
    throw new ApiError(400, "The selected department does not handle this report category.");
  }
  if (input.officerId) {
    const officer = await User.findOne({
      _id: input.officerId, role: "field_officer", status: "active"
    });
    if (!officer) throw new ApiError(400, "An active field officer account is required.");
  }
  const priorOfficer = report.assignedOfficer?.toString();
  report.department = department._id;
  report.assignedOfficer = input.officerId ? new Types.ObjectId(input.officerId) : undefined;
  if (input.priority) report.priority = input.priority;
  if (input.severity) report.severity = input.severity;
  await changeStatus(report, actor.userId, "assigned", "Report assigned.", false);
  await recordAudit(actor.userId, "report.assigned", "report", report.id, {
    departmentId: input.departmentId,
    officerId: input.officerId,
    priority: report.priority,
    severity: report.severity
  });
  await notifyUser(report.reporter.toString(), "Report assigned", `Report ${report.reference} was assigned for action.`, report.id);
  if (input.officerId) {
    await notifyUser(input.officerId, "Report assigned", `Report ${report.reference} was assigned to you.`, report.id);
  }
  if (priorOfficer && priorOfficer !== input.officerId) {
    await notifyUser(priorOfficer, "Report reassigned", `Report ${report.reference} is no longer assigned to you.`, report.id);
  }
  return report;
}

export async function updateProgress(actor: Actor, reportId: string, input: {
  status: "in_progress" | "resolved"; notes?: string;
}) {
  const report = await findReport(reportId);
  if (actor.role !== "field_officer" || report.assignedOfficer?.toString() !== actor.userId) {
    throw new ApiError(403, "Only the assigned field officer may update this report.");
  }
  if (!canTransitionReport(report.status, input.status, "field_officer")) {
    throw new ApiError(409, "The requested field progress transition is not allowed.");
  }
  if (input.status === "resolved" && !input.notes?.trim()) {
    throw new ApiError(400, "Resolution notes are required before marking a report resolved.");
  }
  if (input.status === "resolved") {
    report.resolutionNotes = input.notes;
    report.resolvedAt = new Date();
  }
  await changeStatus(report, actor.userId, input.status, input.notes);
  return report;
}

export async function adminSetStatus(actor: Actor, reportId: string, input: {
  status: "closed" | "in_progress" | "rejected"; note?: string;
}) {
  const report = await findReport(reportId);
  if (!canTransitionReport(report.status, input.status, "administrator")) {
    throw new ApiError(409, "The requested status transition is not allowed.");
  }
  await changeStatus(report, actor.userId, input.status, input.note);
  return report;
}

export async function reviewDuplicate(actor: Actor, reportId: string, duplicateId: string, associate: boolean) {
  const report = await findReport(reportId);
  const duplicate = await findReport(duplicateId);
  if (report.id === duplicate.id) throw new ApiError(400, "A report cannot be a duplicate of itself.");
  if (!report.possibleDuplicates.some((id) => id.toString() === duplicate.id)) {
    throw new ApiError(404, "The selected report is not a potential duplicate.");
  }
  report.possibleDuplicates = report.possibleDuplicates.filter((id) => id.toString() !== duplicate.id);
  if (associate) report.duplicateOf = duplicate._id;
  await report.save();
  await recordAudit(actor.userId, associate ? "report.duplicate_associated" : "report.duplicate_dismissed",
    "report", report.id, { duplicateId });
  return report;
}

function assertCanView(actor: Actor, report: IReport & { _id: Types.ObjectId }) {
  if (actor.role === "administrator") return;
  if (actor.role === "citizen" && referenceId(report.reporter) === actor.userId) return;
  if (actor.role === "field_officer" && referenceId(report.assignedOfficer) === actor.userId) return;
  throw new ApiError(403, "You do not have permission to view this report.");
}

function referenceId(reference: unknown): string | undefined {
  if (reference === undefined || reference === null) return undefined;
  if (reference instanceof Types.ObjectId) return reference.toString();
  if (typeof reference === "object" && "_id" in reference) {
    return referenceId(reference._id);
  }
  return undefined;
}

async function findReport(reportId: string) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, "Report not found.");
  return report;
}

async function changeStatus(report: IReport & { _id: Types.ObjectId; save: () => Promise<unknown> },
  actorId: string, status: ReportStatus, note?: string, notify = true) {
  report.status = status;
  report.statusHistory.push({ status, actor: new Types.ObjectId(actorId), note, createdAt: new Date() });
  await report.save();
  await recordAudit(actorId, "report.status_changed", "report", report._id.toString(), { status, note });
  if (notify) {
    const recipients = new Set([report.reporter.toString(), report.assignedOfficer?.toString()].filter(Boolean) as string[]);
    await Promise.all([...recipients].map((recipient) =>
      notifyUser(recipient, "Report updated", `Report ${report.reference} is now ${status.replace("_", " ")}.`, report._id.toString())
    ));
  }
}

async function findPotentialDuplicates(
  category: IReport["category"],
  coordinates: [number, number],
  since: Date,
  excludeId?: string
) {
  const [longitude, latitude] = coordinates;
  const candidates = await Report.find({
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    category,
    status: { $nin: ["rejected", "closed"] },
    createdAt: { $gte: since },
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: [longitude, latitude] },
        $maxDistance: 250
      }
    }
  }).select("_id").limit(20);
  return candidates.map((candidate) => candidate._id);
}
