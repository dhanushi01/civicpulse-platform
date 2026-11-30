import { ApiError } from "../errors/ApiError";
import { Department, IDepartment } from "../models/Department";
import { recordAudit } from "./auditService";

export async function listDepartments() {
  return Department.find().sort({ name: 1 });
}

export async function createDepartment(actorId: string, input: Pick<IDepartment, "name" | "description" | "categories">) {
  const department = await Department.create(input);
  await recordAudit(actorId, "department.created", "department", department.id);
  return department;
}

export async function updateDepartment(actorId: string, departmentId: string, input: Partial<IDepartment>) {
  const department = await Department.findByIdAndUpdate(departmentId, input, { new: true, runValidators: true });
  if (!department) throw new ApiError(404, "Department not found.");
  await recordAudit(actorId, "department.updated", "department", department.id);
  return department;
}
