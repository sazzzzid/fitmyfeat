"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { textLengthError } from "@/features/marketplace/shared";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import {
  createProductPolicy,
  updateProductPolicy,
  type ProductPolicy,
} from "@/features/marketplace/catalog/api/catalog.fetchers";
import { catalogKeys } from "@/features/marketplace/catalog/api/catalog.keys";
import { useProductPolicies } from "@/features/marketplace/catalog/api/catalog.hooks";

const policySchema = z.object({
  kind: z.enum(["claim", "prohibited_word"]),
  phrase: z.string().superRefine((value, ctx) => {
    const text = value.trim();
    const message = text.length < 2 || text.length > 80 ? "Enter a phrase of 2 to 80 characters." : textLengthError(text, 80, "Enter a phrase.", "Enter a phrase of 2 to 80 characters.");
    if (text.length < 2 || text.length > 80) {
      ctx.addIssue({ code: "custom", message: message ?? "Enter a phrase of 2 to 80 characters." });
    }
  }),
  reason: z.string().superRefine((value, ctx) => {
    const message = textLengthError(value, 500, "Enter a reason.", "Reason must be 500 characters or fewer.");
    if (message) ctx.addIssue({ code: "custom", message });
  }),
});

type PolicyValues = z.infer<typeof policySchema>;

export function AdminProductPolicies() {
  const queryClient = useQueryClient();
  const policies = useProductPolicies();
  const [pending, setPending] = useState<ProductPolicy | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: catalogKeys.productPolicies });
  }

  return (
    <div className="space-y-6">
      <p className="max-w-xl text-sm text-muted-foreground">
        An active phrase in a product name, brand, or description is rejected. Owners see “Product contains a prohibited claim”.
      </p>
      <PolicyForm onCreated={refresh} />
      {policies.isPending ? <LoadingBlock /> : null}
      {policies.isError ? <ErrorBlock message={getErrorMessage(policies.error)} onRetry={() => void policies.refetch()} /> : null}
      {policies.data && policies.data.policies.length === 0 ? <EmptyBlock title="No product policies." /> : null}
      {policies.data && policies.data.policies.length > 0 ? (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {policies.data.policies.map((policy) => (
            <li key={policy.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="text-sm font-medium">{policy.phrase}</p>
                <p className="text-xs text-muted-foreground">{policy.kind === "claim" ? "Claim" : "Prohibited word"}</p>
              </div>
              <Label className="font-normal">
                <Switch checked={policy.isActive} onCheckedChange={() => setPending(policy)} />
                {policy.isActive ? "Active" : "Inactive"}
              </Label>
            </li>
          ))}
        </ul>
      ) : null}
      <ReasonDialog
        open={pending !== null}
        title={pending?.isActive ? "Deactivate phrase" : "Activate phrase"}
        onOpenChange={(open) => { if (!open) setPending(null); }}
        onConfirm={async (reason) => {
          if (!pending) return;
          await updateProductPolicy(pending.id, { isActive: !pending.isActive, reason });
          toast.add({ title: "Policy saved", type: "success" });
          setPending(null);
          await refresh();
        }}
      />
    </div>
  );
}

function PolicyForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const form = useForm<PolicyValues>({
    resolver: zodResolver(policySchema),
    defaultValues: { kind: "prohibited_word", phrase: "", reason: "" },
  });
  const [kind, setKind] = useState<"claim" | "prohibited_word">("prohibited_word");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        setMessage(null);
        try {
          await createProductPolicy({ kind, phrase: values.phrase.trim(), reason: values.reason.trim() });
          form.reset({ kind, phrase: "", reason: "" });
          toast.add({ title: "Policy saved", type: "success" });
          await onCreated();
        } catch (error) {
          setMessage(getErrorMessage(error));
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <ChoiceSelect
        id="policy-kind"
        label="Kind"
        value={kind}
        items={[{ value: "prohibited_word", label: "Prohibited word" }, { value: "claim", label: "Claim" }]}
        onChange={(value) => {
          const next = value === "claim" ? "claim" : "prohibited_word";
          setKind(next);
          form.setValue("kind", next);
        }}
      />
      <FormField id="policy-phrase" label="Phrase" error={form.formState.errors.phrase?.message} {...form.register("phrase")} />
      <div className="space-y-2">
        <Label htmlFor="policy-reason">Reason</Label>
        <Textarea id="policy-reason" maxLength={500} {...form.register("reason")} />
        {form.formState.errors.reason ? <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p> : null}
      </div>
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-fit">
        {form.formState.isSubmitting ? "Saving" : "Add phrase"}
      </Button>
    </form>
  );
}
