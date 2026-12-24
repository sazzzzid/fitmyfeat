import type { CashflowPoint } from "@/features/gym-finance/lib/dashboard-model";
import { addRupees, formatRupees } from "@/lib/format";

function axisRupees(amount: number): string {
  const rupees = Math.abs(amount);
  const sign = amount < 0 ? "−" : "";
  if (rupees >= 100000) {
    return `${sign}${(rupees / 100000).toFixed(1)}L`;
  }
  if (rupees >= 1000) {
    return `${sign}${Math.round(rupees / 1000)}k`;
  }
  return `${sign}${Math.round(rupees)}`;
}

export function CashflowChart({ points }: { points: readonly CashflowPoint[] }) {
  const width = 640;
  const height = 220;
  const pad = { left: 44, right: 8, top: 12, bottom: 28 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const max = Math.max(...points.flatMap((point) => [point.income, point.expense, point.net]), 0);
  const min = Math.min(...points.map((point) => point.net), 0);
  const span = Math.max(max - min, 1);
  const yOf = (value: number) => pad.top + ((max - value) / span) * plotHeight;
  const baseline = yOf(0);
  const slot = plotWidth / Math.max(points.length, 1);
  const bar = Math.max(2, Math.min(8, slot * 0.28));
  const labelStep = points.length > 16 ? Math.ceil(points.length / 6) : points.length > 8 ? 2 : 1;
  const ticks = [max, min < 0 ? 0 : max / 2, min];
  const net = points.map((point, index) => {
    const x = pad.left + slot * index + slot / 2;
    return `${index === 0 ? "M" : "L"} ${x} ${yOf(point.net)}`;
  }).join(" ");
  const income = addRupees(...points.map((point) => point.income));
  const expenses = addRupees(...points.map((point) => point.expense));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Revenue ${formatRupees(income)}, expenses ${formatRupees(expenses)}, net ${formatRupees(income - expenses)}`}
      className="h-56 w-full"
    >
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={pad.left} x2={width - pad.right} y1={yOf(tick)} y2={yOf(tick)} className="stroke-border" />
          <text x={pad.left - 8} y={yOf(tick) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">
            {axisRupees(tick)}
          </text>
        </g>
      ))}
      {points.map((point, index) => {
        const center = pad.left + slot * index + slot / 2;
        const incomeHeight = baseline - yOf(point.income);
        const expenseHeight = baseline - yOf(point.expense);
        return (
          <g key={point.key}>
            <rect
              x={center - bar - 1}
              y={yOf(point.income)}
              width={bar}
              height={Math.max(incomeHeight, 0)}
              rx={1}
              className="fill-primary"
            />
            <rect
              x={center + 1}
              y={yOf(point.expense)}
              width={bar}
              height={Math.max(expenseHeight, 0)}
              rx={1}
              className="fill-foreground/25"
            />
            {index % labelStep === 0 ? (
              <text x={center} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                {point.label}
              </text>
            ) : null}
          </g>
        );
      })}
      <path d={net} fill="none" className="stroke-foreground" strokeWidth={1.5} />
    </svg>
  );
}
