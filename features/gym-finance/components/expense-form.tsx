"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { EXPENSE_CATEGORIES } from "@/features/gym-finance/lib/dashboard-model";
import { paymentMethodLabel } from "@/features/gym-finance/constants";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import {
  emptyExpenseForm,
  expenseFormSchema,
  toExpenseRequest,
  type ExpenseFormValues,
} from "@/features/gym-finance/schemas/expense-form-schema";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createExpense } from "@/features/gym-finance/api/gym-finance.fetchers";
import { gymFinanceKeys } from "@/features/gym-finance/api/gym-finance.keys";
import { PAYMENT_METHODS } from "@/types/payment";

const METHOD_ITEMS = [
  { value: "", label: "Not specified" },
  ...PAYMENT_METHODS.map((method) => ({ value: method, label: paymentMethodLabel(method) })),
];

export function ExpenseForm({ onSaved }: { onSaved?: () => void }) {
  const queryClient = useQueryClient();
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: emptyExpenseForm(),
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await createExpense(toExpenseRequest(values));
      await queryClient.invalidateQueries({ queryKey: gymFinanceKeys.gymFinance });
      form.reset(emptyExpenseForm());
      toast.add({ title: "Expense recorded.", type: "success" });
      onSaved?.();
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <Controller
        control={form.control}
        name="category"
        render={({ field }) => (
          <ChoiceSelect
            id="expense-category"
            label="Category"
            value={field.value}
            items={EXPENSE_CATEGORIES.map((category) => ({ value: category, label: category }))}
            placeholder="Choose a category"
            error={errors.category?.message}
            onChange={field.onChange}
          />
        )}
      />
      <FormField
        id="expense-amount"
        label="Amount (₹)"
        inputMode="decimal"
        error={errors.amount?.message}
        {...form.register("amount")}
      />
      <FormField
        id="expense-paid-on"
        label="Paid on"
        type="date"
        autoComplete="off"
        error={errors.paidOn?.message}
        {...form.register("paidOn")}
      />
      <Controller
        control={form.control}
        name="method"
        render={({ field }) => (
          <ChoiceSelect
            id="expense-method"
            label="Paid with"
            value={field.value}
            items={METHOD_ITEMS}
            placeholder="Not specified"
            error={errors.method?.message}
            onChange={field.onChange}
          />
        )}
      />
      <div className="space-y-2">
        <Label htmlFor="expense-notes">Notes</Label>
        <Textarea
          id="expense-notes"
          autoComplete="off"
          aria-invalid={errors.notes ? true : undefined}
          {...form.register("notes")}
        />
        {errors.notes ? <p className="text-sm text-destructive">{errors.notes.message}</p> : null}
      </div>
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving" : "Add expense"}
      </Button>
    </form>
  );
}
