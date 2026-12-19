import Link from "next/link";
import { CheckCircle2, AlertTriangle, Inbox } from "lucide-react";

export function PageHeader({ title, sub, back, children }: { title: string; sub?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm font-bold text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight md:text-[28px]">{title}</h1>
        {sub && <div className="mt-1 text-muted">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Flash({ msg, err }: { msg?: string; err?: string }) {
  if (!msg && !err) return null;
  return (
    <div
      role="status"
      className={`mb-5 flex items-start gap-2 rounded-xl border-2 px-4 py-3 font-semibold ${err ? "border-danger bg-danger/5 text-danger" : "border-leaf bg-leaf/10 text-[#00753a]"}`}
    >
      {err ? <AlertTriangle className="mt-0.5 size-5 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0" />}
      <span>{err || msg}</span>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-shield px-6 py-10 text-center text-muted">
      <Inbox className="size-8" />
      <div className="font-semibold">{children}</div>
    </div>
  );
}

export function Stat({ label, value, tone = "brand", icon }: { label: string; value: React.ReactNode; tone?: "brand" | "leaf" | "ink" | "danger"; icon: React.ReactNode }) {
  const bg = { brand: "bg-brand", leaf: "bg-leaf text-white", ink: "bg-ink text-white", danger: "bg-danger text-white" }[tone];
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`grid size-12 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink ${bg}`}>{icon}</div>
      <div>
        <div className="text-2xl font-extrabold leading-none">{value}</div>
        <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted">{label}</div>
      </div>
    </div>
  );
}

const STRIPS = ["bg-brand", "bg-leaf", "bg-ink", "bg-danger"];
export function stripFor(id: number) {
  return STRIPS[id % STRIPS.length];
}

export function CourseCard({ href, id, mapel, kelas, sub, right }: { href: string; id: number; mapel: string; kelas: string; sub?: string; right?: React.ReactNode }) {
  return (
    <Link href={href} className="card card-hover block overflow-hidden">
      <div className={`h-3 border-b-[2.5px] border-ink ${stripFor(id)}`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <span className="badge text-ink">{kelas}</span>
          {right}
        </div>
        <div className="mt-3 text-lg font-extrabold leading-snug">{mapel}</div>
        {sub && <div className="mt-1 truncate text-sm text-muted">{sub}</div>}
      </div>
    </Link>
  );
}
