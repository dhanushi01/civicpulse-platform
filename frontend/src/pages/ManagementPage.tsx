import { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, UserCheck, UserRound, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { User, UserRole } from "../types";
import { Card, ErrorMessage, LoadingState, PageHeader } from "../components/ui";

interface UsersResponse {
  users: User[];
  pagination: { total: number };
}

const roles: UserRole[] = ["citizen", "field_officer", "administrator"];
const userId = (user: User) => user.id ?? user._id ?? "";

export default function ManagementPage() {
  const { api, user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const loadUsers = useCallback(async () => {
    setError("");
    const result = await api<UsersResponse>("/users?page=1&limit=100");
    setUsers(result.users);
  }, [api]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadUsers()
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load user accounts.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadUsers]);

  async function update(userId: string, field: "role" | "status", value: string) {
    setUpdating(userId);
    setError("");
    try {
      await api(`/users/${userId}/${field}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: value })
      });
      await loadUsers();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Could not update this account.");
    } finally {
      setUpdating("");
    }
  }

  const filtered = users.filter((item) =>
    `${item.name} ${item.email} ${item.role}`.toLowerCase().includes(search.toLowerCase())
  );
  const activeCount = users.filter((item) => item.status === "active").length;
  const officersCount = users.filter((item) => item.role === "field_officer").length;

  return (
    <>
      <PageHeader eyebrow="Administration" title="People & access" description="Manage account status and assign CivicPulse roles." />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total accounts", count: users.length, icon: Users, tone: "bg-[#eaf4ef] text-forest" },
          { label: "Active accounts", count: activeCount, icon: UserCheck, tone: "bg-[#e9f5ed] text-[#4c9864]" },
          { label: "Field officers", count: officersCount, icon: ShieldCheck, tone: "bg-[#edf2fb] text-[#5674ac]" }
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3.5 p-4">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${item.tone}`}><item.icon size={18} /></span>
            <div><p className="text-xl font-bold text-ink">{item.count}</p><p className="text-[11px] text-[#87958e]">{item.label}</p></div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#edf0ed] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div><h2 className="font-bold text-ink">Account directory</h2><p className="mt-1 text-xs text-[#8b9992]">Role changes revoke the user’s existing refresh sessions.</p></div>
          <label className="relative block sm:w-[280px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#91a098]" />
            <input className="field !py-2.5 !pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people" aria-label="Search users" />
          </label>
        </div>
        {loading ? <LoadingState label="Loading accounts…" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[690px] text-left">
              <thead className="bg-[#fafcf9] text-[10px] font-bold uppercase tracking-[.12em] text-[#94a19a]">
                <tr><th className="px-6 py-3">Person</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Account status</th><th className="px-4 py-3">Access</th></tr>
              </thead>
              <tbody className="divide-y divide-[#f0f3f0]">
                {filtered.map((person) => (
                  <tr key={userId(person)} className="hover:bg-[#fbfcfb]">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#edf4ef] text-forest"><UserRound size={16} /></span>
                        <div><p className="text-xs font-semibold text-ink">{person.name}{userId(person) === (currentUser?.id ?? currentUser?._id) && <span className="ml-1.5 text-[10px] font-normal text-[#96a39d]">(you)</span>}</p><p className="mt-1 text-[10px] text-[#8e9b94]">{person.email}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <select aria-label={`Role for ${person.name}`} disabled={updating === userId(person)}
                        className="rounded-lg border border-[#e1e8e2] bg-white px-2.5 py-2 text-xs font-medium capitalize text-[#51645c] disabled:opacity-50"
                        value={person.role} onChange={(event) => update(userId(person), "role", event.target.value)}>
                        {roles.map((role) => <option key={role} value={role}>{role.replace("_", " ")}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <select aria-label={`Status for ${person.name}`} disabled={updating === userId(person)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold capitalize disabled:opacity-50 ${person.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}
                        value={person.status} onChange={(event) => update(userId(person), "status", event.target.value)}>
                        <option value="active">active</option><option value="inactive">inactive</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-[10px] text-[#8a9991]">{updating === userId(person) ? "Saving…" : "Managed"}</td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-[#84928c]">No accounts match your search.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
