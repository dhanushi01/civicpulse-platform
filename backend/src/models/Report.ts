import { Schema, Types, model } from "mongoose";
import { REPORT_CATEGORIES, ReportCategory } from "./Department";

export const REPORT_STATUSES = [
  "submitted",
  "under_review",
  "assigned",
  "in_progress",
  "resolved",
  "rejected",
  "closed"
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export type ReportPriority = "low" | "medium" | "high" | "critical";
export type ReportSeverity = "low" | "medium" | "high" | "critical";

export interface IReport {
  reference: string;
  reporter: Types.ObjectId;
  category: ReportCategory;
  description: string;
  imageUrls: string[];
  location: { type: "Point"; coordinates: [number, number] };
  status: ReportStatus;
  priority: ReportPriority;
  severity: ReportSeverity;
  department?: Types.ObjectId;
  assignedOfficer?: Types.ObjectId;
  duplicateOf?: Types.ObjectId;
  possibleDuplicates: Types.ObjectId[];
  withdrawalRequested: boolean;
  resolutionNotes?: string;
  resolvedAt?: Date;
  statusHistory: Array<{
    status: ReportStatus;
    actor: Types.ObjectId;
    note?: string;
    createdAt: Date;
  }>;
}

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: REPORT_STATUSES, required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now, required: true }
  },
  { _id: false }
);

const reportSchema = new Schema<IReport>(
  {
    reference: { type: String, required: true, unique: true, index: true },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, enum: REPORT_CATEGORIES, required: true, index: true },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    imageUrls: [{ type: String, trim: true, maxlength: 2048 }],
    location: {
      type: { type: String, enum: ["Point"], required: true, default: "Point" },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coordinates: number[]) =>
            coordinates.length === 2 &&
            coordinates[0] >= -180 &&
            coordinates[0] <= 180 &&
            coordinates[1] >= -90 &&
            coordinates[1] <= 90,
          message: "Location must contain valid longitude and latitude."
        }
      }
    },
    status: { type: String, enum: REPORT_STATUSES, default: "submitted", required: true, index: true },
    priority: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium", required: true, index: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium", required: true },
    department: { type: Schema.Types.ObjectId, ref: "Department", index: true },
    assignedOfficer: { type: Schema.Types.ObjectId, ref: "User", index: true },
    duplicateOf: { type: Schema.Types.ObjectId, ref: "Report" },
    possibleDuplicates: [{ type: Schema.Types.ObjectId, ref: "Report" }],
    withdrawalRequested: { type: Boolean, default: false, required: true },
    resolutionNotes: { type: String, trim: true, maxlength: 5000 },
    resolvedAt: Date,
    statusHistory: { type: [statusHistorySchema], default: [] }
  },
  { timestamps: true }
);

reportSchema.index({ location: "2dsphere" });
reportSchema.index({ createdAt: -1 });
reportSchema.index({ description: "text", reference: "text" });

export const Report = model<IReport>("Report", reportSchema);
