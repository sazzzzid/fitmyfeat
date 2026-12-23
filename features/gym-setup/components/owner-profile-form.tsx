"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/layout/form-field";
import { QueryResult } from "@/components/layout/page-states";
import { ownerProfileIsCreated } from "@/features/gym-setup/components/owner-profile-lock";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { getErrorMessage } from "@/lib/api/client";
import { useOwnerProfile, useSaveOwnerProfile } from "@/features/gym-setup/api/gym-setup.hooks";

const value = (max: number, label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((item) => /[^ \t\r\n]/.test(item), `${label} is required`);

const schema = z.object({
  displayName: value(100, "Display name"),
  contact: value(254, "Contact"),
});

type FormValues = z.infer<typeof schema>;

export function OwnerProfileForm() {
  const user = useCurrentUser();
  const profile = useOwnerProfile();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: "", contact: "" },
  });
  const save = useSaveOwnerProfile({
    onSuccess: () => {
      toast.add({ title: "Account saved", type: "success" });
    },
  });

  useEffect(() => {
    if (profile.data) {
      form.reset(profile.data);
    }
  }, [profile.data, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (ownerProfileIsCreated(profile.data)) {
      return;
    }
    try {
      await save.mutateAsync(values);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  const locked = ownerProfileIsCreated(profile.data);

  return (
    <QueryResult
      isLoading={profile.isLoading}
      isError={profile.isError}
      error={profile.error}
      onRetry={() => void profile.refetch()}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="display-name"
            label="Owner name"
            autoComplete="name"
            disabled={locked}
            className={locked ? "disabled:opacity-100" : undefined}
            error={form.formState.errors.displayName?.message}
            {...form.register("displayName")}
          />
          <div className="space-y-2">
            <FormField
              id="account-email"
              label="Email"
              type="email"
              disabled
              className="disabled:opacity-100"
              value={user.data?.email ?? ""}
            />
            {locked ? null : (
              <p className="text-xs text-subtle-foreground">Your sign-in email. It can&apos;t be changed here.</p>
            )}
          </div>
          <div className="space-y-2">
            <FormField
              id="contact"
              label="Contact"
              autoComplete="tel"
              disabled={locked}
              className={locked ? "disabled:opacity-100" : undefined}
              error={form.formState.errors.contact?.message}
              {...form.register("contact")}
            />
            {locked ? null : (
              <p className="text-xs text-subtle-foreground">A phone number or another way to reach you.</p>
            )}
          </div>
        </div>
        {locked ? (
          <p className="text-sm text-muted-foreground">Owner name, email, and contact can&apos;t be changed.</p>
        ) : null}
        {form.formState.errors.root ? (
          <p className="text-sm text-destructive" role="alert">
            {form.formState.errors.root.message}
          </p>
        ) : null}
        {locked ? null : (
          <Button type="submit" className="h-9" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving" : "Save changes"}
          </Button>
        )}
      </form>
    </QueryResult>
  );
}
