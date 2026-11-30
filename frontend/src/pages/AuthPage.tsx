import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, CircleHelp, MapPinned, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) await register(name, email, password);
      else await login(email, password);
      navigate("/app", { replace: true });
    } catch (submitError) {
      setError(submitError instanceof ApiError ? submitError.message : "Could not connect to CivicPulse. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f9f6] lg:grid lg:grid-cols-[1.04fr_.96fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#153c35] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -left-36 top-24 h-[460px] w-[460px] rounded-full border border-white/10" />
        <div className="absolute -left-14 top-44 h-[340px] w-[340px] rounded-full border border-white/10" />
        <div className="absolute -right-32 -top-32 h-[440px] w-[440px] rounded-full bg-[#1f5a4f]/50 blur-3xl" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e5b66d] text-[#173c34]">
            <MapPinned size={21} strokeWidth={2.2} />
          </div>
          <span className="text-xl font-bold tracking-tight">CivicPulse</span>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#c5ded1]">
            <Sparkles size={14} className="text-[#e7b666]" />
            A clearer view of your city
          </div>
          <h1 className="text-5xl font-semibold leading-[1.1] tracking-[-.04em] xl:text-6xl">
            Small reports.
            <br />
            <span className="text-[#e7b666]">Real change.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-[#c5d5ce]">
            One place to report local infrastructure issues, follow progress, and help city teams get the right work done.
          </p>
          <div className="mt-9 flex flex-wrap gap-5 text-sm text-[#d3e2dc]">
            <span className="flex items-center gap-2"><Check size={16} className="text-[#e7b666]" /> Track every update</span>
            <span className="flex items-center gap-2"><Check size={16} className="text-[#e7b666]" /> Keep your community moving</span>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-[#a8c0b7]">
          <span>Built for better city services</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} /> Your account stays protected</span>
        </div>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between lg:justify-end">
          <Link to="/" className="flex items-center gap-2 font-bold text-ink lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-white"><MapPinned size={18} /></span>
            CivicPulse
          </Link>
          <button type="button" className="btn-quiet !px-2.5 text-xs">
            <CircleHelp size={15} /> Help
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-[410px] flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-[.17em] text-forest">
              {isRegister ? "Get started" : "Welcome back"}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-ink">
              {isRegister ? "Create your account" : "Sign in to CivicPulse"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#74847d]">
              {isRegister
                ? "Join your community and help make local services better."
                : "Pick up where you left off and see what’s moving."}
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="field" autoComplete="name" required minLength={2} maxLength={120}
                  value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex Morgan" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <input id="email" className="field" type="email" autoComplete="email" required maxLength={254}
                value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="label !mb-0" htmlFor="password">Password</label>
                {!isRegister && <span className="text-[11px] text-[#84928c]">Use your account password</span>}
              </div>
              <input id="password" className="field" type="password" autoComplete={isRegister ? "new-password" : "current-password"}
                required minLength={isRegister ? 12 : 1} maxLength={128}
                value={password} onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegister ? "At least 12 characters" : "Enter your password"} />
            </div>
            <button type="submit" className="btn-primary mt-2 w-full !py-3" disabled={submitting}>
              {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#76867f]">
            {isRegister ? "Already have an account?" : "New to CivicPulse?"}{" "}
            <Link className="font-semibold text-forest hover:text-[#10584b]"
              to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <p className="mt-8 text-center text-[11px] leading-5 text-[#99a59f]">
            By continuing, you agree to use CivicPulse responsibly and provide accurate information.
          </p>
        </div>
      </section>
    </main>
  );
}
