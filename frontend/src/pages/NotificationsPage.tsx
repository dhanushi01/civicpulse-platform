import { useEffect, useState } from "react";
import { ArrowRight, Bell, Check, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Notification } from "../types";
import { Button, Card, EmptyState, ErrorMessage, LoadingState, PageHeader, formatDate } from "../components/ui";

interface NotificationsResponse {
  notifications: Notification[];
  pagination: { total: number; pages: number };
}

export default function NotificationsPage() {
  const { api } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  function load() {
    setLoading(true);
    setError("");
    api<NotificationsResponse>("/notifications?page=1&limit=100")
      .then((result) => setNotifications(result.notifications))
      .catch((requestError: unknown) => setError(requestError instanceof ApiError ? requestError.message : "Could not load notifications."))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [api]);

  async function markRead(id: string) {
    setUpdating(id);
    setError("");
    try {
      const result = await api<{ notification: Notification }>(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((items) => items.map((item) => item._id === id ? result.notification : item));
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Could not update this notification.");
    } finally {
      setUpdating("");
    }
  }

  const unreadCount = notifications.filter((item) => !item.readAt).length;
  return (
    <>
      <PageHeader eyebrow="Stay in the loop" title="Notifications" description="Important updates about the reports connected to your account."
        action={unreadCount > 0 ? <span className="rounded-full bg-[#fff4df] px-3 py-2 text-xs font-semibold text-[#9a6a22]">{unreadCount} unread</span> : undefined} />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ef] text-forest"><Bell size={17} /></span>
            <div><h2 className="text-sm font-bold text-ink">Your updates</h2><p className="mt-0.5 text-[10px] text-[#8b9992]">Newest first · saved to your account</p></div>
          </div>
          <button type="button" className="btn-quiet !px-2.5 text-xs" onClick={load}><Clock3 size={14} /> Refresh</button>
        </div>
        {loading ? <LoadingState label="Loading notifications…" /> : notifications.length ? (
          <div className="divide-y divide-[#f0f3f0]">
            {notifications.map((item) => (
              <div key={item._id} className={`flex gap-3 px-5 py-4 sm:px-6 ${item.readAt ? "" : "bg-[#fbfdfb]"}`}>
                <span className={`mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full ${item.readAt ? "bg-[#f0f3f0] text-[#85938c]" : "bg-[#fff3dc] text-[#a27328]"}`}>
                  <Bell size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-ink">{item.title}</p>
                    {!item.readAt && <span className="h-1.5 w-1.5 rounded-full bg-[#e7a43c]" />}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#71817a]">{item.message}</p>
                  <p className="mt-2 text-[10px] text-[#a0aaa4]">{formatDate(item.createdAt)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Link to={`/app/reports/${item.entityId}`} aria-label="Open related report" className="btn-quiet !p-2"><ArrowRight size={15} /></Link>
                  {!item.readAt && (
                    <Button variant="quiet" className="!p-2" onClick={() => markRead(item._id)} disabled={updating === item._id} aria-label="Mark as read">
                      <Check size={15} />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="You’re all caught up" description="Report submissions, assignments, and status changes will appear here." />
        )}
      </Card>
    </>
  );
}
