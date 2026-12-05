"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { marketplaceRequestPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { createProductRequest, getProductRequests } from "@/lib/api/marketplace-support";
import { collectMemberPages } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import { reservingMembers } from "@/lib/marketplace/reservation-flow";
import { productRequestSchema, REQUEST_STATUSES, requestStatusLabel } from "@/lib/marketplace/support";
import { toProductRequest } from "@/lib/marketplace/support";
import type { ProductRequestSummary } from "@/types/marketplace-support";

export function ProductRequests() {
  const [status, setStatus] = useState("");
  const [member, setMember] = useState("");
  const [appliedMember, setAppliedMember] = useState("");
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const requests = useQuery({
    queryKey: queryKeys.productRequests(status, appliedMember),
    queryFn: () => getProductRequests(status, appliedMember),
  });

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">A request is not an order. It does not reserve stock or take payment.</p>
      <NewRequest onCreated={setDuplicates} />
      {duplicates.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card px-4 py-3 text-sm" role="status">
          <p>This may duplicate another open request. The new request was still saved.</p>
          <ul className="space-y-1">
            {duplicates.map((id) => (
              <li key={id}>
                <Link href={marketplaceRequestPath(id)} className="text-primary-strong underline-offset-4 hover:underline">{id}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <form
        className="grid max-w-xl gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setAppliedMember(member.trim());
        }}
      >
        <ChoiceSelect
          id="request-status"
          label="Status"
          value={status.length > 0 ? status : "all"}
          items={[{ value: "all", label: "All statuses" }, ...REQUEST_STATUSES.map((item) => ({ value: item, label: requestStatusLabel(item) }))]}
          onChange={(value) => setStatus(value === "all" ? "" : value)}
        />
        <FormField id="request-member" label="Member name or contact" value={member} onChange={(event) => setMember(event.target.value)} autoComplete="off" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {requests.isPending ? <LoadingBlock /> : null}
      {requests.isError ? <ErrorBlock message={getErrorMessage(requests.error)} onRetry={() => void requests.refetch()} /> : null}
      {requests.data && requests.data.requests.length === 0 ? <EmptyBlock title="No product requests." /> : null}
      <ul className="space-y-3">
        {requests.data?.requests.map((request) => (
          <li key={request.id}>
            <RequestRow request={request} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function RequestRow({ request }: { request: ProductRequestSummary }) {
  return (
    <article className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{request.requestNumber}</h2>
        <p className="text-sm">{requestStatusLabel(request.status)}</p>
      </div>
      <p className="text-sm">{request.memberName ?? "Member"} · {request.productName} · {request.brand}</p>
      <p className="text-sm text-muted-foreground">Quantity {request.quantity} · {formatMarketplaceTime(request.createdAt)}</p>
      {request.escalated ? <p className="text-sm">Open for 7 days. It was not closed automatically.</p> : null}
      {request.flagged ? <p className="text-sm">Flagged. The request was not deleted.</p> : null}
      <Link href={marketplaceRequestPath(request.id)} className="text-sm text-primary-strong underline-offset-4 hover:underline">Open</Link>
    </article>
  );
}

function NewRequest({ onCreated }: { onCreated: (duplicateIds: string[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>New request</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New request</DialogTitle>
          </DialogHeader>
          {open ? (
            <RequestForm onCreated={(ids) => { onCreated(ids); setOpen(false); }} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RequestForm({ onCreated }: { onCreated: (duplicateIds: string[]) => void }) {
  const queryClient = useQueryClient();
  const members = useQuery({ queryKey: queryKeys.reservationMembers, queryFn: () => collectMemberPages() });
  const form = useForm({
    resolver: zodResolver(productRequestSchema),
    defaultValues: {
      memberId: "",
      productName: "",
      brand: "",
      description: "",
      categoryLabel: "",
      variantLabel: "",
      quantity: "1",
      budgetRupees: "",
      note: "",
    },
  });
  const errors = form.formState.errors;
  const choices = reservingMembers(members.data?.members ?? []).map((member) => ({ value: member.id, label: member.fullName }));
  const [memberId, setMemberId] = useState("");

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const created = await createProductRequest(toProductRequest(values));
          onCreated(created.possibleDuplicateRequestIds);
          form.reset();
          setMemberId("");
          toast.add({ title: "Request recorded. This is not an order.", type: "success" });
          await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "product-requests"] });
        } catch (error) {
          form.setError("root", { message: error instanceof Error && error.message ? error.message : "Something went wrong." });
        }
      })}
    >
      {errors.root ? <p className="text-sm text-destructive" role="alert">{errors.root.message}</p> : null}
      {members.isError ? <ErrorBlock message={getErrorMessage(members.error)} onRetry={() => void members.refetch()} /> : null}
      <ChoiceSelect id="request-member-id" label="Member" value={memberId} items={choices} placeholder="Choose a member" error={errors.memberId?.message} onChange={(value) => { setMemberId(value); form.setValue("memberId", value, { shouldValidate: true }); }} />
      <FormField id="request-name" label="Product" error={errors.productName?.message} {...form.register("productName")} />
      <FormField id="request-brand" label="Brand" error={errors.brand?.message} {...form.register("brand")} />
      <div className="space-y-2">
        <Label htmlFor="request-description">Description</Label>
        <Textarea id="request-description" maxLength={2000} {...form.register("description")} />
        {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
      </div>
      <FormField id="request-category" label="Category" error={errors.categoryLabel?.message} {...form.register("categoryLabel")} />
      <FormField id="request-variant" label="Variant" error={errors.variantLabel?.message} {...form.register("variantLabel")} />
      <FormField id="request-quantity" label="Quantity" inputMode="numeric" error={errors.quantity?.message} {...form.register("quantity")} />
      <FormField id="request-budget" label="Budget (₹, optional)" inputMode="decimal" error={errors.budgetRupees?.message} {...form.register("budgetRupees")} />
      <div className="space-y-2">
        <Label htmlFor="request-note">Note (optional)</Label>
        <Textarea id="request-note" maxLength={500} {...form.register("note")} />
        {errors.note ? <p className="text-sm text-destructive">{errors.note.message}</p> : null}
      </div>
      <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving" : "Record request"}</Button>
    </form>
  );
}
