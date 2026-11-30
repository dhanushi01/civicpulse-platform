import { Schema, model } from "mongoose";

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    entityType: { type: String, enum: ["report"], required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    readAt: Date
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
export const Notification = model("Notification", notificationSchema);
