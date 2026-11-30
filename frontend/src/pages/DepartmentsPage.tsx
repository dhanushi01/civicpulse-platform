import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Building2, Check, Plus, Wrench } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Department, ReportCategory } from "../types";
import { Button, Card, ErrorMessage, LoadingState, PageHeader, categoryLabel } from "../components/ui";

interface DepartmentsResponse { departments: Department[] }

const allCategories: ReportCategory[] = [
  "road_damage", "streetlight_malfunction", "water_leakage",
  "garbage_collection", "drainage_blockage", "other"
];

export default function DepartmentsPage() {
  const { api } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDepartments = useCallback(async () => {
    const result = await api<DepartmentsResponse>("/departments");
    setDepartments(result.departments);
  }, [api]);

  useEffect(() => {
    let active = true;
    loadDepartments()
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load departments.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadDepartments]);

  function toggleCategory(category: ReportCategory) {
    setCategories((selected) => selected.includes(category)
      ? selected.filter((item) => item !== category)
      : [...selected, category]);
  }

  async function createDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api("/departments", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), description: description.trim(), categories })
      });
      setName("");
      setDescription("");
      setCategories([]);
      setSuccess("Department added. It’s now available for report assignment.");
      await loadDepartments();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Could not add this department.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(department: Department) {
    setUpdating(department._id);
    setError("");
    try {
      await api(`/departments/${department._id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !department.active })
      });
      await loadDepartments();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Could not update this department.");
    } finally {
      setUpdating("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="Administration" title="Departments" description="Organize city teams by the types of infrastructure work they handle." />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      {success && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4 sm:px-6">
            <div><h2 className="font-bold text-ink">City teams</h2><p className="mt-1 text-xs text-[#8b9992]">{departments.length} departments configured</p></div>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ef] text-forest"><Building2 size={17} /></span>
          </div>
          {loading ? <LoadingState label="Loading departments…" /> : departments.length ? (
            <div className="divide-y divide-[#f0f3f0]">
              {departments.map((department) => (
                <div key={department._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0f5f1] text-forest"><Wrench size={17} /></span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold text-ink">{department.name}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${department.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{department.active ? "Active" : "Inactive"}</span></div>
                      {department.description && <p className="mt-1 text-xs text-[#7b8b83]">{department.description}</p>}
                      <div className="mt-2 flex flex-wrap gap-1.5">{department.categories.map((category) => <span key={category} className="rounded-md bg-[#f3f6f3] px-2 py-1 text-[10px] text-[#667970]">{categoryLabel(category)}</span>)}</div>
                    </div>
                  </div>
                  <Button variant="secondary" className="shrink-0 !px-3 !py-2 text-xs" disabled={updating === department._id} onClick={() => toggleActive(department)}>
                    {updating === department._id ? "Saving…" : department.active ? "Deactivate" : <><Check size={14} /> Activate</>}
                  </Button>
                </div>
              ))}
            </div>
          ) : <div className="p-3"><p className="py-12 text-center text-sm text-[#84928c]">No departments yet. Add a team to start assigning reports.</p></div>}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff4df] text-[#a9792b]"><Plus size={17} /></span>
            <div><h2 className="text-sm font-bold text-ink">Add a department</h2><p className="text-[10px] text-[#8b9992]">Set its name and work categories</p></div>
          </div>
          <form onSubmit={createDepartment} className="mt-5 space-y-4">
            <div><label className="label" htmlFor="departmentName">Department name</label><input id="departmentName" className="field" minLength={2} maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Roads & Highways" /></div>
            <div><label className="label" htmlFor="departmentDescription">Description <span className="font-normal text-[#9aa69f]">(optional)</span></label><textarea id="departmentDescription" className="field min-h-20" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What does this team take care of?" /></div>
            <fieldset>
              <legend className="label">Issue categories handled</legend>
              <div className="space-y-2">
                {allCategories.map((category) => (
                  <label key={category} className="flex cursor-pointer items-center gap-2.5 text-xs text-[#65776f]">
                    <input type="checkbox" className="h-4 w-4 accent-[#176b5b]" checked={categories.includes(category)} onChange={() => toggleCategory(category)} />
                    {categoryLabel(category)}
                  </label>
                ))}
              </div>
            </fieldset>
            <Button className="w-full" disabled={saving || categories.length === 0}><Plus size={15} /> {saving ? "Adding…" : "Add department"}</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
