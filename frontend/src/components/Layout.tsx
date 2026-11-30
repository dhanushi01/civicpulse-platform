import { useEffect, useMemo, useState } from "react";
import {
  Bell, Building2, ChevronDown, FileText, LayoutDashboard, LogOut, Map,
  MapPinned, Menu, ShieldCheck, UserRound, Users, X
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../lib/api";
import type { Notification, UserRole } from "../types";

const roleLabel: Record<UserRole, string> = {
  citizen: "Community member",
  field_officer: "Field officer",
  administrator: "Administrator"
};

export default function Layout() {
  const { user, accessToken, api, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    api<{ notifications: Notification[] }>("/notifications?page=1&limit=100")
      .then(({ notifications }) => {
        if (active) setUnread(notifications.filter((item) => !item.readAt).length);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [api]);

  useEffect(() => {
    if (!accessToken) return;
    const socketUrl = API_BASE_URL.replace(/\/api\/v\d+\/?$/, "");
    const socket = io(socketUrl, { auth: { token: accessToken }, transports: ["websocket"] });
    socket.on("notification:new", () => setUnread((count) => count + 1));
    return () => { socket.disconnect(); };
  }, [accessToken]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navItems = useMemo(() => {
    const base = [
      { to: "/app/dashboard", label: "Overview", icon: LayoutDashboard },
      { to: "/app/reports", label: user?.role === "field_officer" ? "My assignments" : "Issue reports", icon: FileText },
      { to: "/app/map", label: "Issue map", icon: Map },
      { to: "/app/notifications", label: "Notifications", icon: Bell },
      { to: "/app/profile", label: "My profile", icon: UserRound }
    ];
    if (user?.role === "administrator") {
      base.push(
        { to: "/app/people", label: "People", icon: Users },
        { to: "/app/departments", label: "Departments", icon: Building2 },
        { to: "/app/audit", label: "Audit history", icon: ShieldCheck }
      );
    }
    return base;
  }, [user?.role]);

  async function signOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  const activeTitle = navItems.find((item) => location.pathname === item.to)?.label ??
    (location.pathname.includes("/reports/new") ? "New report" :
      location.pathname.includes("/reports/") ? "Report details" : "CivicPulse");

  return (
    <div className="min-h-screen bg-canvas">
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-ink/35 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#e7ece8] bg-white transition-transform lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-[#edf0ed] px-5">
          <button onClick={() => navigate("/app")} className="flex items-center gap-3 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-forest text-white shadow-sm">
              <MapPinned size={20} />
            </span>
            <span>
              <span className="block text-[17px] font-bold tracking-tight text-ink">CivicPulse</span>
              <span className="block text-[10px] font-medium tracking-wide text-[#91a098]">CITY SERVICES, CONNECTED</span>
            </span>
          </button>
          <button className="btn-quiet !p-2 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>

        <div className="px-4 pt-6">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#a0ada6]">Workspace</p>
          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                  isActive ? "bg-[#eaf4ef] text-forest" : "text-[#687a73] hover:bg-[#f4f7f4] hover:text-ink"
                }`
              }>
                <Icon size={18} strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {label === "Notifications" && unread > 0 && (
                  <span className="min-w-5 rounded-full bg-[#e8a43b] px-1.5 py-0.5 text-center text-[10px] font-bold text-[#3e321c]">{unread > 9 ? "9+" : unread}</span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-[#edf0ed] p-4">
          <div className="mb-3 rounded-2xl bg-[#f5f8f5] p-3.5">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#899890]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Your workspace
            </div>
            <p className="truncate text-sm font-semibold text-ink">{roleLabel[user?.role ?? "citizen"]}</p>
            <p className="mt-1 text-[11px] leading-4 text-[#84928c]">Updates stay connected to your account.</p>
          </div>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#71817a] transition hover:bg-rose-50 hover:text-rose-700">
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#e8ede9] bg-[#f8faf8]/95 px-4 backdrop-blur sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button className="btn-quiet !p-2 lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={19} /></button>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.14em] text-[#9aa8a1]">CivicPulse workspace</p>
              <h1 className="mt-0.5 text-sm font-bold text-ink">{activeTitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => navigate("/app/notifications")} aria-label="View notifications"
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#e6ece7] bg-white text-[#667971] transition hover:bg-mint hover:text-forest">
              <Bell size={18} />
              {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#e6a23c]" />}
            </button>
            <span className="hidden h-8 w-px bg-[#e5ebe6] sm:block" />
            <div className="hidden text-right sm:block">
              <p className="max-w-[150px] truncate text-xs font-bold text-ink">{user?.name}</p>
              <p className="mt-0.5 text-[10px] capitalize text-[#85948d]">{user?.role.replace("_", " ")}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#dbece3] text-xs font-bold text-forest">
              {user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
            </div>
            <ChevronDown size={15} className="hidden text-[#94a19b] sm:block" />
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          <Outlet />
        </main>
        <footer className="px-4 pb-6 text-center text-[10px] text-[#a0aaa4] sm:px-7 lg:px-9">
          CivicPulse · Better city services start with being heard
        </footer>
      </div>
    </div>
  );
}
