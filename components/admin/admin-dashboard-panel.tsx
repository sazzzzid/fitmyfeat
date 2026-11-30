import Link from "next/link";
import { cn } from "@/lib/utils";

export function AdminDashboardPanel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card px-5 py-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminKpiCard({
  label,
  value,
  support,
  href,
  action,
  prominent,
}: {
  label: string;
  value: React.ReactNode;
  support: string;
  href?: string | null;
  action?: string | null;
  prominent?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-36 flex-col rounded-xl border bg-card px-5 py-4",
        prominent ? "border-primary-strong/35" : "border-border",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span
          className={cn("size-2 shrink-0 rounded-full", prominent ? "bg-primary" : "bg-muted-foreground/35")}
          aria-hidden="true"
        />
      </div>
      <div className={cn("mt-3 text-3xl font-semibold tabular-nums tracking-tight", prominent && "text-primary-strong")}>
        {value}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{support}</p>
      {href && action ? (
        <Link href={href} className="mt-auto pt-3 text-xs font-medium text-foreground hover:underline">
          {action}
        </Link>
      ) : (
        <span className="mt-auto pt-3" />
      )}
    </div>
  );
}