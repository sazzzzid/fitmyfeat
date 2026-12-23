"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/layout/form-field";
import {
  gymFormSchema,
  toGymFormValues,
  toGymUpdates,
  type GymFormValues,
} from "@/features/gym-setup/schemas/gym-form-schema";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { GymLogoField } from "@/features/gym-setup/components/gym-logo-field";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { updateGymProfile, updateGymSetup } from "@/features/gym-setup/api/gyms.fetchers";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import type { Gym } from "@/features/gym-setup/types/gym";

export function GymEditDialog({
  open,
  gym,
  onOpenChange,
}: {
  open: boolean;
  gym: Gym;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit gym</DialogTitle>
          <DialogDescription>
            Details can be changed until you submit the gym for approval. After that they are locked.
          </DialogDescription>
        </DialogHeader>
        {open ? <GymEditForm key={gym.id} gym={gym} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function GymEditForm({ gym, onDone }: { gym: Gym; onDone: () => void }) {
  const queryClient = useQueryClient();
  const form = useForm<GymFormValues>({
    resolver: zodResolver(gymFormSchema),
    defaultValues: toGymFormValues(gym),
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    const updates = toGymUpdates(values, gym);
    if (!updates.profile && !updates.setup) {
      form.setError("root", { message: "No changes to save." });
      return;
    }
    try {
      let saved: Gym = gym;
      if (updates.profile) {
        saved = await updateGymProfile(updates.profile);
      }
      if (updates.setup) {
        saved = await updateGymSetup(updates.setup);
      }
      queryClient.setQueryData(gymSetupKeys.gym, saved);
      toast.add({ title: "Gym saved", type: "success" });
      onDone();
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="gym-name" label="Gym name" autoComplete="off" error={errors.gymName?.message} {...form.register("gymName")} />
        <GymLogoField gym={gym} />
        <FormField id="gym-contact" label="Contact" autoComplete="off" error={errors.contact?.message} {...form.register("contact")} />
        <FormField id="gym-timing" label="Opening hours" autoComplete="off" error={errors.timing?.message} {...form.register("timing")} />
        <div className="sm:col-span-2">
          <FormField id="gym-address" label="Address" autoComplete="off" error={errors.address?.message} {...form.register("address")} />
        </div>
        <div className="space-y-2">
          <FormField id="gym-email" label="Contact email" type="email" autoComplete="off" error={errors.contactEmail?.message} {...form.register("contactEmail")} />
          <p className="text-xs text-subtle-foreground">Optional.</p>
        </div>
        <div className="space-y-2">
          <FormField id="gym-maps" label="Map link" type="url" autoComplete="off" placeholder="https://" error={errors.mapsUrl?.message} {...form.register("mapsUrl")} />
          <p className="text-xs text-subtle-foreground">Optional. Must start with https://</p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="gym-description">Description</Label>
          <Textarea
            id="gym-description"
            autoComplete="off"
            className="min-h-20"
            aria-invalid={errors.description ? true : undefined}
            {...form.register("description")}
          />
          {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
          <p className="text-xs text-subtle-foreground">Optional. Up to 500 characters.</p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={submitting} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
