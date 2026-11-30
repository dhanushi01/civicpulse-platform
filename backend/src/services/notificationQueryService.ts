import { ApiError } from "../errors/ApiError";
import { Notification } from "../models/Notification";
import { paginationResult } from "../middleware/pagination";

export async function listNotifications(userId: string, page: number, limit: number) {
  const filter = { user: userId };
  const [notifications, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Notification.countDocuments(filter)
  ]);
  return { notifications, pagination: paginationResult(page, limit, total) };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found.");
  return notification;
}
