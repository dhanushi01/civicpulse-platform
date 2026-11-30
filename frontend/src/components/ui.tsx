import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { ReportStatus } from "../types";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
}) {
  const styles = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    quiet: "btn-quiet"
  };
  return <button className={`${styles[variant]} ${className}`} {...props}>{children}</button>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`surface ${className}`}>{children}</section>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-forest">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#71827b]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const statusStyles: Record<ReportStatus, string> = {
  submitted: "bg-sky-50 text-sky-700 ring-sky-200",
  under_review: "bg-violet-50 text-violet-700 ring-violet-200",
  assigned: "bg-amber-50 text-amber-800 ring-amber-200",
  in_progress: "bg-orange-50 text-orange-700 ring-orange-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  closed: "bg-slate-100 text-slate-700 ring-slate-200"
};

export function StatusPill({ status }: { status: ReportStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusStyles[status]}`}>
      {status.replace("_", " ")}
    </span>
  );
}

export function PriorityPill({ priority }: { priority: string }) {
  const tone = priority === "critical" ? "text-rose-700 bg-rose-50" :
    priority === "high" ? "text-orange-700 bg-orange-50" :
    priority === "low" ? "text-slate-600 bg-slate-100" : "text-amber-700 bg-amber-50";
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tone}`}>{priority}</span>;
}

export function LoadingState({ label = "Loading your workspace…" }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-sm text-[#73837c]">
      <LoaderCircle className="animate-spin text-forest" size={22} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessMessage({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-6 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-mint text-forest">
        <span className="text-xl">✳</span>
      </div>
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-[#7b8b84]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function categoryLabel(value: string) {
  return value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}
