import { Report } from "../models/Report";

export async function getDashboardAnalytics(from?: Date, to?: Date) {
  const dateFilter = from || to
    ? { createdAt: { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) } }
    : {};
  const [total, byStatus, byCategory, byPriority, bySeverity, byDepartment] = await Promise.all([
    Report.countDocuments(dateFilter),
    Report.aggregate([{ $match: dateFilter }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Report.aggregate([{ $match: dateFilter }, { $group: { _id: "$category", count: { $sum: 1 } } }]),
    Report.aggregate([{ $match: dateFilter }, { $group: { _id: "$priority", count: { $sum: 1 } } }]),
    Report.aggregate([{ $match: dateFilter }, { $group: { _id: "$severity", count: { $sum: 1 } } }]),
    Report.aggregate([
      { $match: dateFilter },
      { $group: { _id: "$department", total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $in: ["$status", ["resolved", "closed"]] }, 1, 0] } } } },
      { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "department" } },
      { $unwind: { path: "$department", preserveNullAndEmptyArrays: true } },
      { $project: { departmentId: "$_id", department: "$department.name", total: 1, resolved: 1 } }
    ])
  ]);
  return { total, byStatus, byCategory, byPriority, bySeverity, byDepartment };
}

export async function getReportTrends(from: Date, to: Date) {
  return Report.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to } } },
    { $group: {
      _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" }, day: { $dayOfMonth: "$createdAt" } },
      count: { $sum: 1 }
    } },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
  ]);
}
