import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft, ArrowUpRight, Check, Clock3, Flag, MapPin, Pencil, RotateCcw,
  Save, ShieldCheck, UserRound, Wrench, X
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type {
  Department, Priority, Report, ReportCategory, User
} from "../types";
import {
  Button, Card, ErrorMessage, LoadingState, PageHeader, PriorityPill,
  StatusPill, categoryLabel, formatDate
} from "../components/ui";

interface ReportResponse { report: Report }
interface DepartmentsResponse { departments: Department[] }
interface UsersResponse { users: User[] }
const userId = (user: User) => user.id ?? user._id ?? "";

function reference(value: unknown) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value) return String(value._id);
  return "";
}

function labelForUser(value: unknown) {
  if (value && typeof value === "object" && "name" in value) return String(value.name);
  return "Not assigned";
}

export default function ReportDetailPage() {
  const { reportId = "" } = useParams();
  const { user, api } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [report, setReport] = useState<Report | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [officers, setOfficers] = useState<User[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [severity, setSeverity] = useState<Priority>("medium");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [editing, setEditing] = useState(false);
  const [editCategory, setEditCategory] = useState<ReportCategory>("other");
  const [editDescription, setEditDescription] = useState("");
  const [editImages, setEditImages] = useState("");
  const [editLongitude, setEditLongitude] = useState("");
  const [editLatitude, setEditLatitude] = useState("");
  const [reviewingDuplicate, setReviewingDuplicate] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const created = Boolean((location.state as { created?: boolean } | null)?.created);

  const loadReport = useCallback(async () => {
    setError("");
    const result = await api<ReportResponse>(`/reports/${reportId}`);
    setReport(result.report);
    setDepartmentId(reference(result.report.department));
    setOfficerId(reference(result.report.assignedOfficer));
    setPriority(result.report.priority);
    setSeverity(result.report.severity);
  }, [api, reportId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api<ReportResponse>(`/reports/${reportId}`)
      .then(({ report: result }) => {
        if (!active) return;
        setReport(result);
        setDepartmentId(reference(result.department));
        setOfficerId(reference(result.assignedOfficer));
        setPriority(result.priority);
        setSeverity(result.severity);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load this report.");
      })
      .finally(() => { if (active) setLoading(false); });
    if (user?.role === "administrator") {
      api<DepartmentsResponse>("/departments")
        .then(({ departments: result }) => { if (active) setDepartments(result.filter((item) => item.active)); })
        .catch(() => undefined);
      api<UsersResponse>("/users?page=1&limit=100")
        .then(({ users: result }) => { if (active) setOfficers(result.filter((item) => item.role === "field_officer" && item.status === "active")); })
        .catch(() => undefined);
    }
    return () => { active = false; };
  }, [api, reportId, user?.role]);

  async function perform(action: () => Promise<unknown>, success?: string): Promise<boolean> {
    setWorking(true);
    setError("");
    try {
      await action();
      await loadReport();
      if (success) navigate(location.pathname, { replace: true, state: null });
      return true;
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : "That update couldn’t be saved.");
      return false;
    } finally {
      setWorking(false);
    }
  }

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!departmentId) {
      setError("Choose a department before assigning this report.");
      return;
    }
    await perform(() => api(`/reports/${reportId}/assign`, {
      method: "POST",
      body: JSON.stringify({ departmentId, ...(officerId ? { officerId } : {}), priority, severity })
    }));
  }

  async function resolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await perform(() => api(`/reports/${reportId}/progress`, {
      method: "PATCH",
      body: JSON.stringify({ status: "resolved", notes: resolutionNotes })
    }));
  }

  function beginEdit() {
    if (!report) return;
    setEditCategory(report.category);
    setEditDescription(report.description);
    setEditImages(report.imageUrls.join("\n"));
    setEditLongitude(String(report.location.coordinates[0]));
    setEditLatitude(String(report.location.coordinates[1]));
    setEditing(true);
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await perform(() => api(`/reports/${reportId}`, {
      method: "PATCH",
      body: JSON.stringify({
        category: editCategory,
        description: editDescription,
        imageUrls: editImages.split(/\r?\n/).map((value) => value.trim()).filter(Boolean),
        coordinates: [Number(editLongitude), Number(editLatitude)]
      })
    }));
    if (saved) setEditing(false);
  }

  if (loading) return <LoadingState label="Loading report details…" />;
  if (!report) return <div className="space-y-4"><Link to="/app/reports" className="btn-quiet"><ArrowLeft size={16} /> Back to reports</Link>{error && <ErrorMessage message={error} />}</div>;

  const admin = user?.role === "administrator";
  const fieldOfficer = user?.role === "field_officer";
  const citizen = user?.role === "citizen";
  const canAssign = admin && ["submitted", "under_review", "assigned"].includes(report.status);
  const canEdit = user?.role === "citizen" && report.status === "submitted";
  const canWithdraw = citizen && !report.withdrawalRequested && !["resolved", "rejected", "closed"].includes(report.status);
  const departmentName = typeof report.department === "object" && report.department ? report.department.name : "No department";
  const coordinates = report.location.coordinates;

  return (
    <>
      <PageHeader
        eyebrow={`Report ${report.reference}`}
        title={categoryLabel(report.category)}
        description={`Submitted ${formatDate(report.createdAt)} · Updated ${formatDate(report.updatedAt)}`}
        action={<Link to="/app/reports" className="btn-secondary"><ArrowLeft size={16} /> All reports</Link>}
      />
      {created && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">Your report was submitted. You’ll receive an update when its status changes.</div>}
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_350px]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0ed] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#788880]"><Flag size={15} className="text-forest" /> {report.reference}</div>
              <div className="flex items-center gap-2">
                <PriorityPill priority={report.priority} /><StatusPill status={report.status} />
                {canEdit && !editing && <Button variant="secondary" className="!px-2.5 !py-1.5 text-xs" onClick={beginEdit}><Pencil size={13} /> Edit</Button>}
              </div>
            </div>
            <div className="p-5 sm:p-6">
              {editing ? (
                <form onSubmit={saveEdit} className="space-y-4">
                  <div><label className="label" htmlFor="editCategory">Issue category</label>
                    <select id="editCategory" className="field" value={editCategory} onChange={(event) => setEditCategory(event.target.value as ReportCategory)}>
                      {["road_damage", "streetlight_malfunction", "water_leakage", "garbage_collection", "drainage_blockage", "other"].map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}
                    </select>
                  </div>
                  <div><label className="label" htmlFor="editDescription">Description</label><textarea id="editDescription" className="field min-h-28" minLength={10} maxLength={5000} required value={editDescription} onChange={(event) => setEditDescription(event.target.value)} /></div>
                  <div><label className="label" htmlFor="editImages">Photo URLs <span className="font-normal text-[#9ba7a0]">(one HTTPS URL per line)</span></label><textarea id="editImages" className="field min-h-20" value={editImages} onChange={(event) => setEditImages(event.target.value)} placeholder="https://…" /></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="label" htmlFor="editLongitude">Longitude</label><input id="editLongitude" className="field" type="number" step="any" min="-180" max="180" required value={editLongitude} onChange={(event) => setEditLongitude(event.target.value)} /></div>
                    <div><label className="label" htmlFor="editLatitude">Latitude</label><input id="editLatitude" className="field" type="number" step="any" min="-90" max="90" required value={editLatitude} onChange={(event) => setEditLatitude(event.target.value)} /></div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={working}><Save size={14} /> {working ? "Saving…" : "Save changes"}</Button>
                    <Button variant="secondary" type="button" disabled={working} onClick={() => setEditing(false)}><X size={14} /> Cancel</Button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="whitespace-pre-wrap text-sm leading-7 text-[#52655e]">{report.description}</p>
                  {report.imageUrls.length > 0 && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {report.imageUrls.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-[#e7ece8]"><img src={url} alt="Evidence attached to this report" className="h-48 w-full object-cover" /></a>)}
                </div>
              )}
                </>
              )}
              <div className="mt-6 grid gap-3 border-t border-[#edf0ed] pt-5 sm:grid-cols-3">
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-[#9ba7a0]">Severity</p><p className="mt-1 text-sm font-semibold capitalize text-ink">{report.severity}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-[#9ba7a0]">Department</p><p className="mt-1 text-sm font-semibold text-ink">{departmentName}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-[#9ba7a0]">Assigned officer</p><p className="mt-1 text-sm font-semibold text-ink">{labelForUser(report.assignedOfficer)}</p></div>
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div><h2 className="font-bold text-ink">Progress history</h2><p className="mt-1 text-xs text-[#8b9992]">Every update, in order</p></div>
              <Clock3 size={18} className="text-[#96a39d]" />
            </div>
            <div className="mt-6 space-y-0">
              {report.statusHistory.slice().reverse().map((entry, index) => (
                <div key={`${entry.status}-${entry.createdAt}-${index}`} className="relative flex gap-3 pb-6 last:pb-0">
                  {index !== report.statusHistory.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-24px)] w-px bg-[#e6ece7]" />}
                  <span className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full ${index === 0 ? "bg-forest text-white" : "bg-[#edf3ee] text-forest"}`}>
                    {index === 0 ? <Check size={14} /> : <Clock3 size={13} />}
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2"><StatusPill status={entry.status} /><span className="text-[10px] text-[#9aa69f]">{formatDate(entry.createdAt)}</span></div>
                    <p className="mt-1.5 text-xs leading-5 text-[#71817a]">{entry.note || `Report marked ${entry.status.replace("_", " ")}.`}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {report.possibleDuplicates.length > 0 && admin && (
            <Card className="p-5">
              <h2 className="font-bold text-ink">Potential duplicates</h2>
              <p className="mt-1 text-xs text-[#84928c]">Review nearby reports with a similar category before associating them.</p>
              <div className="mt-4 space-y-2">
                {report.possibleDuplicates.map((duplicate) => typeof duplicate === "object" && (
                  <div key={duplicate._id} className="rounded-xl bg-[#f7f9f7] p-3">
                    <Link to={`/app/reports/${duplicate._id}`} className="flex items-center justify-between text-xs hover:text-forest">
                      <span className="font-semibold text-ink">{duplicate.reference} · {categoryLabel(duplicate.category)}</span><ArrowUpRight size={14} className="text-forest" />
                    </Link>
                    <div className="mt-2 flex gap-2">
                      <Button variant="secondary" className="!px-2.5 !py-1.5 text-[10px]" disabled={working || reviewingDuplicate === duplicate._id}
                        onClick={async () => {
                          setReviewingDuplicate(duplicate._id);
                          await perform(() => api(`/reports/${reportId}/duplicates/${duplicate._id}/review`, { method: "POST", body: JSON.stringify({ associate: true }) }));
                          setReviewingDuplicate("");
                        }}>Associate</Button>
                      <Button variant="quiet" className="!px-2.5 !py-1.5 text-[10px]" disabled={working || reviewingDuplicate === duplicate._id}
                        onClick={async () => {
                          setReviewingDuplicate(duplicate._id);
                          await perform(() => api(`/reports/${reportId}/duplicates/${duplicate._id}/review`, { method: "POST", body: JSON.stringify({ associate: false }) }));
                          setReviewingDuplicate("");
                        }}>Not a duplicate</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ef] text-forest"><MapPin size={17} /></span>
              <div><h2 className="text-sm font-bold text-ink">Issue location</h2><p className="text-[10px] text-[#8b9992]">Coordinates on the city map</p></div>
            </div>
            <div className="mt-4 rounded-xl bg-[#f5f8f5] p-3">
              <p className="text-xs font-semibold text-ink">{coordinates[1].toFixed(5)}, {coordinates[0].toFixed(5)}</p>
              <p className="mt-1 text-[10px] text-[#87958e]">Latitude, longitude</p>
            </div>
            <Link to="/app/map" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-forest">Open issue map <ArrowUpRight size={13} /></Link>
          </Card>

          {canAssign && (
            <Card className="p-5">
              <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff4df] text-[#a9792b]"><UserRound size={17} /></span><div><h2 className="text-sm font-bold text-ink">Review & assign</h2><p className="text-[10px] text-[#8b9992]">Coordinate the next step</p></div></div>
              {report.status === "submitted" && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button variant="secondary" disabled={working} onClick={() => perform(() => api(`/reports/${reportId}/review`, { method: "POST", body: JSON.stringify({ decision: "under_review" }) }))}>Start review</Button>
                  <Button variant="secondary" disabled={working} className="!text-rose-700" onClick={() => perform(() => api(`/reports/${reportId}/review`, { method: "POST", body: JSON.stringify({ decision: "rejected", note: "Report rejected by administrator." }) }))}>Reject</Button>
                </div>
              )}
              <form className="mt-4 space-y-3 border-t border-[#edf0ed] pt-4" onSubmit={assign}>
                <div><label className="label" htmlFor="department">Department</label>
                  <select id="department" className="field" required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}>
                    <option value="">Select department</option>
                    {departments.map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}
                  </select>
                </div>
                <div><label className="label" htmlFor="officer">Field officer</label>
                  <select id="officer" className="field" value={officerId} onChange={(event) => setOfficerId(event.target.value)}>
                    <option value="">Leave unassigned</option>
                    {officers.map((officer) => <option key={userId(officer)} value={userId(officer)}>{officer.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="label" htmlFor="priority">Priority</label><select id="priority" className="field" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>{["low", "medium", "high", "critical"].map((item) => <option key={item}>{item}</option>)}</select></div>
                  <div><label className="label" htmlFor="severity">Severity</label><select id="severity" className="field" value={severity} onChange={(event) => setSeverity(event.target.value as Priority)}>{["low", "medium", "high", "critical"].map((item) => <option key={item}>{item}</option>)}</select></div>
                </div>
                <Button type="submit" className="w-full" disabled={working || departments.length === 0}><Wrench size={15} /> {working ? "Saving…" : "Assign report"}</Button>
                {departments.length === 0 && <p className="text-[10px] text-amber-700">Add an active department that handles {categoryLabel(report.category)} first.</p>}
              </form>
            </Card>
          )}

          {fieldOfficer && report.assignedOfficer && reference(report.assignedOfficer) === user?.id && (
            <Card className="p-5">
              <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#edf2fb] text-[#5674ac]"><Wrench size={17} /></span><div><h2 className="text-sm font-bold text-ink">Update work</h2><p className="text-[10px] text-[#8b9992]">Keep the resident informed</p></div></div>
              {report.status === "assigned" && <Button className="mt-4 w-full" disabled={working} onClick={() => perform(() => api(`/reports/${reportId}/progress`, { method: "PATCH", body: JSON.stringify({ status: "in_progress" }) }))}><Wrench size={15} /> Start work</Button>}
              {report.status === "in_progress" && (
                <form onSubmit={resolve} className="mt-4 space-y-3">
                  <label className="label" htmlFor="resolutionNotes">Resolution notes</label>
                  <textarea id="resolutionNotes" className="field min-h-24" minLength={1} maxLength={5000} required value={resolutionNotes} onChange={(event) => setResolutionNotes(event.target.value)} placeholder="Describe the inspection or work completed…" />
                  <Button type="submit" className="w-full" disabled={working}><Check size={15} /> Mark resolved</Button>
                </form>
              )}
            </Card>
          )}

          {admin && report.status === "resolved" && (
            <Card className="p-5">
              <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9f5ed] text-[#4c9864]"><ShieldCheck size={17} /></span><div><h2 className="text-sm font-bold text-ink">Verify resolution</h2><p className="text-[10px] text-[#8b9992]">Close the report or reopen work</p></div></div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button disabled={working} onClick={() => perform(() => api(`/reports/${reportId}/status`, { method: "PATCH", body: JSON.stringify({ status: "closed" }) }))}><Check size={15} /> Close</Button>
                <Button variant="secondary" disabled={working} onClick={() => perform(() => api(`/reports/${reportId}/status`, { method: "PATCH", body: JSON.stringify({ status: "in_progress", note: "Reopened for follow-up." }) }))}><RotateCcw size={15} /> Reopen</Button>
              </div>
            </Card>
          )}

          {canWithdraw && (
            <Card className="p-5">
              <h2 className="text-sm font-bold text-ink">Need to withdraw?</h2>
              <p className="mt-1 text-xs leading-5 text-[#84928c]">You can request that the city team close this report if it’s no longer needed.</p>
              <Button variant="secondary" className="mt-4 w-full" disabled={working} onClick={() => perform(() => api(`/reports/${reportId}/withdraw`, { method: "POST" }))}>Request withdrawal</Button>
            </Card>
          )}
          {report.withdrawalRequested && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">A withdrawal request is awaiting administrator review.</div>}

          {report.resolutionNotes && (
            <Card className="p-5">
              <h2 className="text-sm font-bold text-ink">Resolution notes</h2>
              <p className="mt-2 text-xs leading-5 text-[#6e7f77]">{report.resolutionNotes}</p>
              {report.resolvedAt && <p className="mt-2 text-[10px] text-[#9aa69f]">Resolved {formatDate(report.resolvedAt)}</p>}
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
