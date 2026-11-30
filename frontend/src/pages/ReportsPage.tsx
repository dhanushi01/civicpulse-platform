import { useEffect, useState } from "react";
import { ArrowDownUp, ArrowRight, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Report, ReportCategory, ReportStatus } from "../types";
import {
  Card, EmptyState, ErrorMessage, LoadingState, PageHeader, PriorityPill,
  StatusPill, categoryLabel, formatDate
} from "../components/ui";

interface ReportsResponse {
  reports: Report[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

const categories: ReportCategory[] = [
  "road_damage", "streetlight_malfunction", "water_leakage",
  "garbage_collection", "drainage_blockage", "other"
];
const statuses: ReportStatus[] = [
  "submitted", "under_review", "assigned", "in_progress", "resolved", "rejected", "closed"
];

export default function ReportsPage() {
  const { api, user } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "20", sortBy: "createdAt", order: "desc" });
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    const timer = window.setTimeout(() => {
      api<ReportsResponse>(`/reports?${params.toString()}`)
        .then((result) => { if (active) setData(result); })
        .catch((requestError: unknown) => {
          if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load reports.");
        })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 220 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [api, page, search, category, status]);

  const canCreate = user?.role === "citizen";
  return (
    <>
      <PageHeader
        eyebrow={user?.role === "field_officer" ? "Field operations" : "Issue tracking"}
        title={user?.role === "field_officer" ? "My assignments" : "Issue reports"}
        description={user?.role === "administrator"
          ? "Review incoming reports, prioritize work, and keep every issue moving."
          : user?.role === "field_officer"
            ? "Your assigned infrastructure work, all in one place."
            : "Track the issues you have reported and stay up to date on every change."}
        action={canCreate ? <Link to="/app/reports/new" className="btn-primary"><Plus size={17} /> New report</Link> : undefined}
      />

      <Card className="mb-5 p-3 sm:p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_190px_190px]">
          <label className="relative block">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#91a098]" />
            <input className="field !pl-10" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search reference or description" aria-label="Search reports" />
          </label>
          <label className="relative">
            <SlidersHorizontal size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a098]" />
            <select className="field !pl-9" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categories.map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}
            </select>
          </label>
          <label className="relative">
            <ArrowDownUp size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a098]" />
            <select className="field !pl-9" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {statuses.map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}
            </select>
          </label>
        </div>
      </Card>

      {error && <div className="mb-5"><ErrorMessage message={error} /></div>}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-bold text-ink">{data?.pagination.total ?? 0} reports</h2>
            <p className="mt-1 text-xs text-[#8b9992]">Results are scoped to your account and role</p>
          </div>
          <span className="rounded-full bg-[#f2f6f2] px-3 py-1.5 text-[11px] font-semibold text-[#697b73]">Page {page}</span>
        </div>
        {loading ? <LoadingState label="Loading reports…" /> : data?.reports.length ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-[#fafcf9] text-[10px] font-bold uppercase tracking-[.12em] text-[#94a19a]">
                  <tr>
                    <th className="px-6 py-3">Issue</th>
                    {user?.role === "administrator" && <th className="px-4 py-3">Reported by</th>}
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reported</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f3f0]">
                  {data.reports.map((report) => (
                    <tr key={report._id} className="transition hover:bg-[#fbfcfb]">
                      <td className="max-w-[360px] px-6 py-4">
                        <Link to={`/app/reports/${report._id}`} className="block">
                          <span className="block truncate text-sm font-semibold text-ink hover:text-forest">{categoryLabel(report.category)}</span>
                          <span className="mt-1 block truncate text-xs text-[#83918a]">{report.reference} · {report.description}</span>
                        </Link>
                      </td>
                      {user?.role === "administrator" && <td className="px-4 py-4 text-xs text-[#697a73]">{typeof report.reporter === "object" ? report.reporter.name : "—"}</td>}
                      <td className="px-4 py-4"><PriorityPill priority={report.priority} /></td>
                      <td className="px-4 py-4"><StatusPill status={report.status} /></td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-[#83918a]">{formatDate(report.createdAt)}</td>
                      <td className="px-4 py-4"><Link to={`/app/reports/${report._id}`} aria-label={`View ${report.reference}`} className="grid h-8 w-8 place-items-center rounded-lg text-[#91a098] hover:bg-mint hover:text-forest"><ArrowRight size={16} /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-[#f0f3f0] md:hidden">
              {data.reports.map((report) => (
                <Link to={`/app/reports/${report._id}`} key={report._id} className="block px-4 py-4 hover:bg-[#fbfcfb]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{categoryLabel(report.category)}</p>
                      <p className="mt-1 truncate text-xs text-[#83918a]">{report.reference}</p>
                    </div>
                    <StatusPill status={report.status} />
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#6d7f77]">{report.description}</p>
                  <div className="mt-3 flex items-center justify-between"><PriorityPill priority={report.priority} /><span className="text-[11px] text-[#96a29c]">{formatDate(report.createdAt)}</span></div>
                </Link>
              ))}
            </div>
            {data.pagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-[#edf0ed] px-5 py-3">
                <span className="text-xs text-[#84928c]">Page {data.pagination.page} of {data.pagination.pages}</span>
                <div className="flex gap-2">
                  <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="btn-secondary !px-3 !py-2 text-xs">Previous</button>
                  <button disabled={page >= data.pagination.pages} onClick={() => setPage((value) => value + 1)} className="btn-secondary !px-3 !py-2 text-xs">Next</button>
                </div>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title={search || category || status ? "No matching reports" : "No reports yet"}
            description={search || category || status ? "Try changing the search or filters to find another issue." : canCreate ? "When you submit a city issue, it will appear here with its full progress history." : "Reports assigned to or managed by you will appear here."}
            action={canCreate && !search && !category && !status ? <Link to="/app/reports/new" className="btn-primary"><Plus size={16} /> Report an issue</Link> : undefined}
          />
        )}
      </Card>
    </>
  );
}
