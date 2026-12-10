import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "info" | "muted" | "destructive";

const TONE: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  muted: "text-muted-foreground",
  destructive: "text-destructive",
};

export function StatusText({
  label,
  tone,
  className,
}: {
  label: string;
  tone: StatusTone;
  className?: string;
}) {
  return (
    <span className={cn("text-sm font-medium", TONE[tone], className)}>
      <span aria-hidden="true">● </span>
      {label}
    </span>
  );
}
