import { MessageCircle, MessageSquareText, Smartphone, TriangleAlert, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

function OverviewCard({
  label,
  value,
  unit,
  note,
  icon: Icon,
  loading,
  attention,
}: {
  label: string;
  value: number | null;
  unit?: string;
  note: string;
  icon: LucideIcon;
  loading: boolean;
  attention?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
          attention && "bg-destructive/10 text-destructive",
        )}
        aria-hidden="true"
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-6 w-16" />
        ) : (
          <p className={cn("text-2xl leading-8 font-semibold tabular-nums", attention && "text-destructive")}>
            {value === null ? "—" : formatCount(value)}
            {unit && value !== null ? <span className="ml-1.5 text-sm font-normal text-muted-foreground">{unit}</span> : null}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
    </div>
  );
}

/** Communication metrics only. Message counts follow the delivery date range below. */
export function CommunicationOverview({
  activeTemplates,
  templatesLoading,
  whatsappSent,
  smsSent,
  failed,
  deliveryLoading,
}: {
  activeTemplates: number | null;
  templatesLoading: boolean;
  whatsappSent: number | null;
  smsSent: number | null;
  failed: number | null;
  deliveryLoading: boolean;
}) {
  return (
    <section aria-label="Communication overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <OverviewCard
        label="Active templates"
        value={activeTemplates}
        note="Currently available"
        icon={MessageSquareText}
        loading={templatesLoading}
      />
      <OverviewCard
        label="WhatsApp"
        value={whatsappSent}
        unit="sent"
        note="Selected period"
        icon={MessageCircle}
        loading={deliveryLoading}
      />
      <OverviewCard
        label="SMS"
        value={smsSent}
        unit="sent"
        note="Selected period"
        icon={Smartphone}
        loading={deliveryLoading}
      />
      <OverviewCard
        label="Failed messages"
        value={failed}
        note="Selected period"
        icon={TriangleAlert}
        loading={deliveryLoading}
        attention={failed !== null && failed > 0}
      />
    </section>
  );
}
