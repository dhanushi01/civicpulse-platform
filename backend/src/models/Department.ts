import { Schema, model } from "mongoose";

export const REPORT_CATEGORIES = [
  "road_damage",
  "streetlight_malfunction",
  "water_leakage",
  "garbage_collection",
  "drainage_blockage",
  "other"
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export interface IDepartment {
  name: string;
  description?: string;
  categories: ReportCategory[];
  active: boolean;
}

const departmentSchema = new Schema<IDepartment>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, unique: true },
    description: { type: String, trim: true, maxlength: 1000 },
    categories: [{ type: String, enum: REPORT_CATEGORIES, required: true }],
    active: { type: Boolean, default: true, required: true }
  },
  { timestamps: true }
);

export const Department = model<IDepartment>("Department", departmentSchema);
