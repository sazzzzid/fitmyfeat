"use client";

import type { FinanceRange } from "@/lib/finance-range";
import { FormField } from "@/components/layout/form-field";

export function DateRangeFields({
  idPrefix,
  range,
  onChange,
  error,
}: {
  idPrefix: string;
  range: FinanceRange;
  onChange: (next: FinanceRange) => void;
  error: string | null;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:max-w-md sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-from`}
          label="From"
          type="date"
          autoComplete="off"
          value={range.from}
          onChange={(event) => onChange({ from: event.target.value, to: range.to })}
        />
        <FormField
          id={`${idPrefix}-to`}
          label="To"
          type="date"
          autoComplete="off"
          value={range.to}
          onChange={(event) => onChange({ from: range.from, to: event.target.value })}
        />
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">{error}</p>
      ) : null}
    </div>
  );
}
