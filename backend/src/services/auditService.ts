import { Types } from "mongoose";
import { AuditLog } from "../models/AuditLog";

export async function recordAudit(
  actorId: string | undefined,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {}
) {
  await AuditLog.create({
    actor: actorId ? new Types.ObjectId(actorId) : undefined,
    action,
    entityType,
    entityId: new Types.ObjectId(entityId),
    metadata
  });
}
