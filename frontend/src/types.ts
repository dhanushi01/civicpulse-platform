export type UserRole = "citizen" | "field_officer" | "administrator";
export type ReportCategory =
  | "road_damage"
  | "streetlight_malfunction"
  | "water_leakage"
  | "garbage_collection"
  | "drainage_blockage"
  | "other";
export type ReportStatus =
  | "submitted"
  | "under_review"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "rejected"
  | "closed";
export type Priority = "low" | "medium" | "high" | "critical";

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  status: "active" | "inactive";
}

export interface Department {
  _id: string;
  name: string;
  description?: string;
  categories: ReportCategory[];
  active: boolean;
}

export interface Report {
  _id: string;
  reference: string;
  reporter: User | string;
  category: ReportCategory;
  description: string;
  imageUrls: string[];
  location: { type: "Point"; coordinates: [number, number] };
  status: ReportStatus;
  priority: Priority;
  severity: Priority;
  department?: Department | string;
  assignedOfficer?: User | string;
  duplicateOf?: { reference: string; status: ReportStatus } | string;
  possibleDuplicates: Array<{ _id: string; reference: string; category: ReportCategory; status: ReportStatus } | string>;
  withdrawalRequested: boolean;
  resolutionNotes?: string;
  resolvedAt?: string;
  statusHistory: Array<{
    status: ReportStatus;
    actor: User | string;
    note?: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  entityType: "report";
  entityId: string;
  readAt?: string;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiEnvelope<T> {
  [key: string]: T | Pagination | unknown;
}
