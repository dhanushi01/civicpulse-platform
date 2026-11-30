import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ClipboardList, Clock3, MapPin,
  Plus, ShieldCheck, Siren, TrendingUp, Wrench
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Priority, Report, ReportStatus, UserRole } from "../types";
import {
  Card, EmptyState, ErrorMessage, LoadingState, PageHeader, PriorityPill,
  StatusPill, categoryLabel, formatDate
} from "../components/ui";

interface ReportResponse {
  reports: Report[];
  pagination: { total: number };
}

interface CountGroup {
  _id: string;
  count: number;
}

interface Analytics {
  total: number;
  byStatus: CountGroup[];
  byCategory: CountGroup[];
  byPriority: CountGroup[];
  bySeverity: CountGroup[];
  byDepartment: Array<{ department?: string; total: number; resolved: number }>;
}

const roleCopy: Record<UserRole, { title: string; sub: string; icon: typeof ShieldCheck }> = {
  citizen: {
    title: "Your voice keeps the city moving.",
    sub: "Report an issue, follow its progress, and see the difference your community is making.",
    icon: MapPin
  },
  field_officer: {
    title: "Your work makes a visible difference.",
    sub: "Review your assignments, share progress, and help close the loop for residents.",
    icon: Wrench
  },
  administrator: {
    title: "A clearer picture. Better decisions.",
    sub: "See what needs attention, coordinate teams, and keep city services moving forward.",
    icon: ShieldCheck
  }
};

const statusNames: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  assigned: "Assigned",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
  closed: "Closed"
};

export default function DashboardPage() {
  const { user, api } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const reportRequest = api<ReportResponse>("/reports?page=1&limit=100&sortBy=createdAt&order=desc");
    const analyticsRequest = user?.role === "administrator"
      ? api<Analytics>("/analytics/dashboard")
      : Promise.resolve(null);
    Promise.all([reportRequest, analyticsRequest])
      .then(([reportData, analyticsData]) => {
        if (!active) return;
        setReports(reportData.reports);
        setTotal(reportData.pagination.total);
        setAnalytics(analyticsData);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError
          ? requestError.message
          : "Could not load your workspace. Check the API connection and try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api, user?.role]);

  const statusCounts = useMemo(() => {
    if (analytics) return Object.fromEntries(analytics.byStatus.map((item) => [item._id, item.count]));
    return reports.reduce<Record<string, number>>((counts, report) => {
      counts[report.status] = (counts[report.status] ?? 0) + 1;
      return counts;
    }, {});
  }, [analytics, reports]);

  if (!user) return null;
  const copy = roleCopy[user.role];
  const GreetingIcon = copy.icon;
  const resolved = (statusCounts.resolved ?? 0) + (statusCounts.closed ?? 0);
  const inMotion = (statusCounts.assigned ?? 0) + (statusCounts.in_progress ?? 0);
  const statCards = user.role === "administrator" ? [
    { title: "All reports", value: analytics?.total ?? 0, note: "In selected period", icon: ClipboardList, color: "bg-[#eaf4ef] text-forest", trend: "Live count" },
    { title: "Needs attention", value: (statusCounts.submitted ?? 0) + (statusCounts.under_review ?? 0), note: "Awaiting review", icon: Siren, color: "bg-[#fff4df] text-[#ad741f]", trend: "Review queue" },
    { title: "In the field", value: inMotion, note: "Assigned or underway", icon: Wrench, color: "bg-[#edf2fb] text-[#5674ac]", trend: "Active work" },
    { title: "Resolved", value: resolved, note: "Completed or closed", icon: ShieldCheck, color: "bg-[#e9f5ed] text-[#4c9864]", trend: "Total resolved" }
  ] : [
    { title: user.role === "citizen" ? "Your reports" : "My assignments", value: total, note: "All time", icon: ClipboardList, color: "bg-[#eaf4ef] text-forest", trend: "Your activity" },
    { title: "Needs attention", value: statusCounts.submitted ?? statusCounts.assigned ?? 0, note: user.role === "citizen" ? "Recently submitted" : "Ready to start", icon: Clock3, color: "bg-[#fff4df] text-[#ad741f]", trend: "Current queue" },
    { title: "In progress", value: statusCounts.in_progress ?? 0, note: "Being worked on", icon: Wrench, color: "bg-[#edf2fb] text-[#5674ac]", trend: "Work underway" },
    { title: "Resolved", value: resolved, note: "Completed or closed", icon: ShieldCheck, color: "bg-[#e9f5ed] text-[#4c9864]", trend: "Positive impact" }
  ];

  if (loading) return <LoadingState />;

  return (
    <>
      <PageHeader eyebrow="Your city, in focus" title={`Good day, ${user.name.split(" ")[0]}.`} description="Here’s what’s happening across your CivicPulse workspace." />
      {error && <div className="mb-5"><ErrorMessage message={error} /></div>}

      <section className="relative mb-6 overflow-hidden rounded-[24px] bg-[#173f37] px-6 py-7 text-white shadow-card sm:px-8 sm:py-8">
        <div className="absolute -right-10 -top-32 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-1 top-[-88px] h-56 w-56 rounded-full border border-white/10" />
        <div className="absolute bottom-[-80px] right-40 h-56 w-56 rounded-full bg-[#2b7463]/30 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-[#d9e8e1]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e7b666]" /> {user.role.replace("_", " ")} workspace
            </div>
            <h2 className="max-w-xl text-[25px] font-semibold leading-tight tracking-[-.03em] sm:text-[30px]">{copy.title}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#c5d8d0]">{copy.sub}</p>
            <Link to={user.role === "citizen" ? "/app/reports/new" : "/app/reports"}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#e9b565] px-4 py-2.5 text-sm font-bold text-[#233c33] transition hover:bg-[#f1c47b]">
              {user.role === "citizen" ? <><Plus size={17} /> Report an issue</> : <>Open my work queue <ArrowRight size={16} /></>}
            </Link>
          </div>
          <div className="hidden h-[142px] w-[142px] shrink-0 place-items-center rounded-[32px] border border-white/10 bg-white/[.06] md:grid">
            <GreetingIcon size={64} strokeWidth={1.2} className="text-[#e7b666]" />
          </div>
        </div>
      </section>

      <section className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ title, value, note, icon: Icon, color, trend }, index) => {
          const TrendIcon = index === 1 ? ArrowDownRight : ArrowUpRight;
          return (
            <Card key={title} className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></span>
                <span className="flex items-center gap-1 text-[10px] font-semibold text-[#93a199]"><TrendIcon size={13} /> {trend}</span>
              </div>
              <p className="mt-4 text-[26px] font-bold tracking-tight text-ink">{value}</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#52655e]">{title}</span>
                <span className="text-[10px] text-[#96a39d]">{note}</span>
              </div>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-bold text-ink">Recent reports</h2>
              <p className="mt-1 text-xs text-[#8b9992]">The latest activity in your workspace</p>
            </div>
            <Link to="/app/reports" className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:text-[#10584b]">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {reports.length === 0 ? (
            <EmptyState title="Nothing to show just yet" description="When reports are submitted or assigned, you’ll find them here." />
          ) : (
            <div className="divide-y divide-[#f0f3f0]">
              {reports.slice(0, 5).map((report) => (
                <Link to={`/app/reports/${report._id}`} key={report._id}
                  className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#fafcf9] sm:px-6">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f0f5f1] text-forest"><MapPin size={17} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{categoryLabel(report.category)}</p>
                    <p className="mt-1 truncate text-xs text-[#84928c]">{report.reference} · {formatDate(report.createdAt)}</p>
                  </div>
                  <div className="hidden items-center gap-2 sm:flex">
                    <PriorityPill priority={report.priority as Priority} />
                    <StatusPill status={report.status as ReportStatus} />
                  </div>
                  <ArrowRight size={15} className="shrink-0 text-[#a2aea8]" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-bold text-ink">{user.role === "administrator" ? "Report pulse" : "Your progress"}</h2>
              <p className="mt-1 text-xs text-[#8b9992]">A snapshot of open work</p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eef4ef] text-forest"><TrendingUp size={17} /></span>
          </div>
          <div className="mt-6 space-y-4">
            {Object.entries(statusNames).slice(0, 5).map(([status, label]) => {
              const count = statusCounts[status] ?? 0;
              const denominator = analytics?.total ?? Math.max(total, 1);
              const percentage = Math.min(100, Math.round((count / Math.max(denominator, 1)) * 100));
              const colors: Record<string, string> = {
                submitted: "bg-sky-400", under_review: "bg-violet-400", assigned: "bg-amber-400",
                in_progress: "bg-orange-400", resolved: "bg-emerald-500"
              };
              return (
                <div key={status}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#687972]">{label}</span>
                    <span className="font-bold text-ink">{count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#edf1ee]">
                    <div className={`h-full rounded-full ${colors[status] ?? "bg-slate-400"}`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <Link to="/app/reports" className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4ebe5] py-2.5 text-xs font-bold text-[#50665d] transition hover:bg-[#f6faf6]">
            Explore reports <ArrowRight size={14} />
          </Link>
        </Card>
      </div>
    </>
  );
}
