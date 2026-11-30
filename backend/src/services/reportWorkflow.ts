import { ReportStatus } from "../models/Report";
import { UserRole } from "../models/User";

const transitions: Partial<Record<UserRole, Partial<Record<ReportStatus, ReportStatus[]>>>> = {
  administrator: {
    submitted: ["under_review", "rejected", "assigned"],
    under_review: ["under_review", "rejected", "assigned"],
    assigned: ["assigned"],
    resolved: ["closed", "in_progress"]
  },
  field_officer: {
    assigned: ["in_progress"],
    in_progress: ["resolved"]
  }
};

export function canTransitionReport(from: ReportStatus, to: ReportStatus, role: UserRole) {
  return transitions[role]?.[from]?.includes(to) ?? false;
}
