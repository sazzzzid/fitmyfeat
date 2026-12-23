"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  lifecycleActions,
  lifecycleLabel,
  lifecycleNeedsConfirm,
  toOrganizationFormValues,
  toOrganizationPatch,
} from "@/features/organizations/lib/organization-actions";
import { FormField } from "@/components/layout/form-field";
import { gymFormSchema, isGymEmail, type GymFormValues } from "@/features/gym-setup";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { assignOrganizationOwner, changeOrganizationStatus, updateOrganization } from "@/features/organizations/api/organizations.fetchers";
import { operationsKeys } from "@/features/operations";
import { organizationKeys } from "@/features/organizations/api/organizations.keys";
import type { LifecycleAction, OrganizationProfile } from "@/features/organizations/types/organization";

function saveOrganization(queryClient: ReturnType<typeof useQueryClient>, organization: OrganizationProfile) {
  queryClient.setQueryData(organizationKeys.organization(organization.id), organization);
  void queryClient.invalidateQueries({ queryKey: organizationKeys.organizations });
  void queryClient.invalidateQueries({ queryKey: operationsKeys.dashboardOperations });
}

export function OrganizationEditDialog({
  organization,
  open,
  onOpenChange,
}: {
  organization: OrganizationProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit organization</DialogTitle>
          <DialogDescription>Status does not change. Empty optional fields are cleared.</DialogDescription>
        </DialogHeader>
        {open ? (
          <OrganizationEditForm organization={organization} onDone={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function OrganizationEditForm({ organization, onDone }: { organization: OrganizationProfile; onDone: () => void }) {
  const queryClient = useQueryClient();
  const form = useForm<GymFormValues>({
    resolver: zodResolver(gymFormSchema),
    defaultValues: toOrganizationFormValues(organization),
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const patch = toOrganizationPatch(values, organization);
    if (!patch) {
      form.setError("root", { message: "No changes to save." });
      return;
    }
    try {
      const saved = await updateOrganization(organization.id, patch);
      saveOrganization(queryClient, saved);
      toast.add({ title: "Organization saved", type: "success" });
      onDone();
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? <p className="text-sm text-destructive" role="alert">{errors.root.message}</p> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="org-name" label="Gym name" error={errors.gymName?.message} {...form.register("gymName")} />
        <FormField id="org-contact" label="Contact" error={errors.contact?.message} {...form.register("contact")} />
        <FormField id="org-timing" label="Opening hours" error={errors.timing?.message} {...form.register("timing")} />
        <FormField id="org-email" label="Contact email" type="email" error={errors.contactEmail?.message} {...form.register("contactEmail")} />
        <div className="sm:col-span-2">
          <FormField id="org-address" label="Address" error={errors.address?.message} {...form.register("address")} />
        </div>
        <div className="sm:col-span-2">
          <FormField id="org-maps" label="Map link" placeholder="https://" error={errors.mapsUrl?.message} {...form.register("mapsUrl")} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="org-description">Description</Label>
          <Textarea id="org-description" {...form.register("description")} />
          {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
        </div>
      </div>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving" : "Save"}
      </Button>
    </form>
  );
}

const ownerSchema = z.object({
  ownerEmail: z.string().refine(isGymEmail, "Enter an email like name@example.com"),
});

export function AssignOwnerDialog({
  organization,
  open,
  onOpenChange,
}: {
  organization: OrganizationProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<{ ownerEmail: string }>({
    resolver: zodResolver(ownerSchema),
    defaultValues: { ownerEmail: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = await assignOrganizationOwner(organization.id, values.ownerEmail);
      saveOrganization(queryClient, saved);
      toast.add({ title: "Owner assigned", type: "success" });
      onOpenChange(false);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign owner</DialogTitle>
          <DialogDescription>The account must already be a gym owner without a gym.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {form.formState.errors.root ? (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          ) : null}
          <FormField
            id="next-owner"
            label="Owner email"
            type="email"
            error={form.formState.errors.ownerEmail?.message}
            {...form.register("ownerEmail")}
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Assigning" : "Assign owner"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const CONFIRM: Record<LifecycleAction, string> = {
  activate: "Activate this organization?",
  deactivate: "Deactivate this organization? Its status becomes inactive.",
  suspend: "Suspend this organization?",
  restore: "Restore this organization to active?",
  archive: "Archive this organization? It leaves the default list.",
};

export function LifecycleControls({ organization }: { organization: OrganizationProfile }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<LifecycleAction | null>(null);
  const [pending, setPending] = useState<LifecycleAction | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const actions = lifecycleActions(organization.status);

  async function run(action: LifecycleAction) {
    setPending(action);
    setMessage(null);
    try {
      const saved = await changeOrganizationStatus(organization.id, action);
      saveOrganization(queryClient, saved);
      toast.add({ title: `${lifecycleLabel(action)} complete`, type: "success" });
      setConfirming(null);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action}
            type="button"
            variant={action === "archive" || action === "suspend" ? "destructive" : "outline"}
            disabled={pending !== null}
            onClick={() => {
              if (lifecycleNeedsConfirm(action)) {
                setMessage(null);
                setConfirming(action);
                return;
              }
              void run(action);
            }}
          >
            {pending === action ? "Working" : lifecycleLabel(action)}
          </Button>
        ))}
      </div>
      {message && !confirming ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <AlertDialog open={confirming !== null} onOpenChange={(open) => { if (!open) setConfirming(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirming ? lifecycleLabel(confirming) : "Confirm"}</AlertDialogTitle>
            <AlertDialogDescription>{confirming ? CONFIRM[confirming] : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending !== null}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              disabled={pending !== null || confirming === null}
              onClick={() => {
                if (confirming) {
                  void run(confirming);
                }
              }}
            >
              {pending ? "Working" : "Confirm"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
