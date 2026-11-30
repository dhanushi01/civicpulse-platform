import { Types } from "mongoose";
import { Notification } from "../models/Notification";
import { emitToUser } from "../realtime/socket";

export async function notifyUser(
  userId: string,
  title: string,
  message: string,
  entityId: string
) {
  const notification = await Notification.create({
    user: new Types.ObjectId(userId),
    title,
    message,
    entityType: "report",
    entityId: new Types.ObjectId(entityId)
  });
  emitToUser(userId, "notification:new", notification);
  return notification;
}
