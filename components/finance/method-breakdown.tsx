import { methodShares, type MethodShare } from "@/components/finance/dashboard-model";
import { paymentMethodLabel } from "@/components/finance/labels";
import { formatPaise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { GymIncome } from "@/types/finance";
import type { FinanceRange } from "@/lib/finance-range";

const STROKE = ["stroke-primary", "stroke-foreground", "stroke-muted-foreground"] as const;

export function MethodBreakdown({
  income,
  range,
}: {
  income: readonly GymIncome[];
  range: FinanceRange;
}) {
  const breakdown = methodShares(income, range);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">Collected</p>
        <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{formatPaise(breakdown.totalPaise)}</p>
      </div>
      {breakdown.totalPaise === 0 ? (
        <p className="text-sm text-muted-foreground">No collections in this range.</p>
      ) : (
        <div className="flex items-center gap-5">
          <Donut shares={breakdown.shares} />
          <ul className="flex min-w-0 flex-1 flex-col gap-2">
            {breakdown.shares.map((share, index) => (
              <li key={share.method} className="flex items-center justify-between gap-3 text-sm">
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <span
                    className={cn("size-2 rounded-full", index === 0 ? "bg-primary" : index === 1 ? "bg-foreground" : "bg-muted-foreground")}
                    aria-hidden="true"
                  />
                  {paymentMethodLabel(share.method)}
                </span>
                <span className="tabular-nums">{share.percent}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Donut({ shares }: { shares: readonly MethodShare[] }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const segments = shares.reduce<readonly { share: MethodShare; rotation: number; index: number }[]>(
    (items, share, index) => {
      const used = items.reduce((sum, item) => sum + item.share.percent, 0);
      return [...items, { share, rotation: -90 + used * 3.6, index }];
    },
    [],
  );
  return (
    <svg viewBox="0 0 96 96" className="size-24 shrink-0" aria-hidden="true">
      <circle cx="48" cy="48" r={radius} fill="none" className="stroke-muted" strokeWidth="10" />
      {segments.map(({ share, rotation, index }) => {
        if (share.percent === 0) {
          return null;
        }
        const length = (share.percent / 100) * circumference;
        return (
          <circle
            key={share.method}
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeDasharray={`${length} ${circumference - length}`}
            strokeLinecap="butt"
            transform={`rotate(${rotation} 48 48)`}
            className={STROKE[index]}
          />
        );
      })}
    </svg>
  );
}
