import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { LockKeyhole, Save, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { User } from "../types";
import { Button, Card, ErrorMessage, PageHeader, SuccessMessage } from "../components/ui";

interface ProfileResponse { user: User }

export default function ProfilePage() {
  const { user, api, updateCurrentUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setName(user?.name ?? "");
  }, [user?.name]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (password && password !== confirmPassword) {
      setError("The new passwords don’t match.");
      return;
    }
    if (!name.trim() && !password) {
      setError("Change your name or enter a new password before saving.");
      return;
    }
    setSaving(true);
    try {
      const body = { ...(name.trim() ? { name: name.trim() } : {}), ...(password ? { password } : {}) };
      const result = await api<ProfileResponse>("/users/me", { method: "PATCH", body: JSON.stringify(body) });
      updateCurrentUser(result.user);
      setPassword("");
      setConfirmPassword("");
      setSuccess(password
        ? "Profile updated. Your refresh sessions were revoked, so you may need to sign in again."
        : "Your profile was updated.");
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Account settings" title="My profile" description="Manage the details connected to your CivicPulse account." />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      {success && <div className="mb-4"><SuccessMessage message={success} /></div>}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#eaf4ef] text-forest"><UserRound size={20} /></span>
            <div><h2 className="font-bold text-ink">Personal information</h2><p className="mt-1 text-xs text-[#8b9992]">Your email address is used to sign in.</p></div>
          </div>
          <form onSubmit={submit} className="max-w-xl space-y-4">
            <div><label className="label" htmlFor="profileName">Full name</label><input id="profileName" className="field" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></div>
            <div><label className="label" htmlFor="profileEmail">Email address</label><input id="profileEmail" className="field bg-[#f7f9f7] text-[#7b8b83]" disabled value={user?.email ?? ""} /></div>
            <div className="border-t border-[#edf0ed] pt-5">
              <div className="mb-4 flex items-center gap-2"><LockKeyhole size={16} className="text-forest" /><p className="text-xs font-bold text-ink">Change password <span className="font-normal text-[#9ba7a0]">(optional)</span></p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label" htmlFor="newPassword">New password</label><input id="newPassword" className="field" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 12 characters" /></div>
                <div><label className="label" htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" className="field" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Repeat new password" /></div>
              </div>
            </div>
            <div className="pt-2"><Button type="submit" disabled={saving}><Save size={15} /> {saving ? "Saving…" : "Save changes"}</Button></div>
          </form>
        </Card>
        <Card className="p-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf2fb] text-[#5674ac]"><LockKeyhole size={18} /></span>
          <h2 className="mt-4 text-sm font-bold text-ink">Account role</h2>
          <p className="mt-1 text-xs text-[#8b9992]">Your current CivicPulse access</p>
          <span className="mt-4 inline-flex rounded-full bg-[#f0f5f1] px-3 py-1.5 text-xs font-semibold capitalize text-forest">{user?.role.replace("_", " ")}</span>
          <p className="mt-4 text-xs leading-5 text-[#84928c]">If you believe your role is incorrect, contact an administrator. Keep your password private and use a unique password for this account.</p>
        </Card>
      </div>
    </>
  );
}
