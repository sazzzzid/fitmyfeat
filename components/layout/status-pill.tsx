import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type PillTone = "success" | "warning" | "danger" | "muted";

const TONE: Record<PillTone, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
};

/** A small dot-and-label status. The label carries the meaning, so color is never the only signal. */
export function StatusPill({ label, tone, className }: { label: string; tone: PillTone; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", TONE[tone], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </Badge>
  );
}
