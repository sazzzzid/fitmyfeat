"use client";

import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { financeRangeError, type FinanceRange } from "@/lib/finance-range";
import { formatDay } from "@/lib/format";

/** `YYYY-MM-DD` as a local date, so the calendar shows the same day the user picked. */
function toDate(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, date ?? 1);
}

function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * One month at a time. The first click starts a range, the second ends it and applies it. The arrows move
 * between months and keep the start, so a range can cross months.
 * react-calendar reports only the finished range, so `started` tracks the first click for the hint.
 */
export function DateRangePicker({ range, onChange }: { range: FinanceRange; onChange: (next: FinanceRange) => void }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = toDate(range.to);

  function changeOpen(next: boolean) {
    setOpen(next);
    setStarted(false);
    setError(null);
  }

  function select(from: Date, to: Date) {
    const chosen = { from: toDay(from), to: toDay(to) };
    const problem = financeRangeError(chosen.from, chosen.to);
    if (problem) {
      setError(problem);
      return;
    }
    onChange(chosen);
    changeOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" className="h-9 justify-start font-normal" />}>
        <CalendarIcon className="text-muted-foreground" />
        <span className="tabular-nums">
          {range.from === range.to ? formatDay(range.from) : `${formatDay(range.from)} – ${formatDay(range.to)}`}
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto">
        <Calendar
          selectRange
          showNeighboringMonth={false}
          value={[toDate(range.from), end]}
          defaultActiveStartDate={new Date(end.getFullYear(), end.getMonth(), 1)}
          maxDate={new Date()}
          onClickDay={() => {
            setStarted(!started);
            setError(null);
          }}
          onChange={(value) => {
            if (Array.isArray(value) && value[0] && value[1]) {
              select(value[0], value[1]);
            }
          }}
        />
        <p className={error ? "mt-3 text-sm text-destructive" : "mt-3 text-sm text-muted-foreground"} role={error ? "alert" : undefined}>
          {error ?? (started ? "Select the end date." : "Select the start date.")}
        </p>
      </PopoverContent>
    </Popover>
  );
}
