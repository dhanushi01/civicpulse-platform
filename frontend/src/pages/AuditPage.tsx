import { useEffect, useState } from "react";
import { Activity, Clock3, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import { Card, EmptyState, ErrorMessage, LoadingState, PageHeader, formatDate } from "../components/ui";

interface AuditEntry {
  _id: string;
  actor?: { name: string; email: string } | string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

interface AuditResponse {
  logs: AuditEntry[];
  pagination: { total: number };
}

function actorName(actor: AuditEntry["actor"]) {
  if (actor && typeof actor === "object") return actor.name;
  return actor ? "System" : "Automated process";
}

function actionLabel(action: string) {
  return action.replace(/\./g, " ").replace(/_/g, " ");
}

export default function AuditPage() {
  const { api } = useAuth();
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<AuditResponse>("/audit?page=1&limit=100")
      .then((result) => {
        if (!active) return;
        setLogs(result.logs);
        setTotal(result.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load audit history.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api]);

  return (
    <>
      <PageHeader eyebrow="Administration" title="Audit history" description="A chronological record of key user and report activity." />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#edf2fb] text-[#5674ac]"><ShieldCheck size={17} /></span>
            <div><h2 className="text-sm font-bold text-ink">Activity log</h2><p className="mt-0.5 text-[10px] text-[#8b9992]">{total} recorded actions</p></div>
          </div>
          <Clock3 size={17} className="text-[#96a39d]" />
        </div>
        {loading ? <LoadingState label="Loading audit history…" /> : logs.length ? (
          <div className="divide-y divide-[#f0f3f0]">
            {logs.map((entry) => (
              <div key={entry._id} className="flex gap-3 px-5 py-4 sm:px-6">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f1f5f1] text-[#74877e]"><Activity size={15} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold capitalize text-ink">{actionLabel(entry.action)}</p>
                    <span className="rounded-full bg-[#f3f6f3] px-2 py-0.5 text-[9px] font-semibold capitalize text-[#72827b]">{entry.entityType}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#76867e]">By {actorName(entry.actor)} · record {entry.entityId}</p>
                  {Object.keys(entry.metadata ?? {}).length > 0 && <pre className="mt-2 overflow-auto rounded-lg bg-[#f8faf8] p-2 text-[10px] text-[#71817a]">{JSON.stringify(entry.metadata, null, 2)}</pre>}
                </div>
                <time className="shrink-0 text-[10px] text-[#9aa69f]">{formatDate(entry.createdAt)}</time>
              </div>
            ))}
          </div>
        ) : <EmptyState title="No activity recorded yet" description="Important administrative and report changes will show here." />}
      </Card>
    </>
  );
}
