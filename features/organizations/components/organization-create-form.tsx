"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toCreateOrganizationBody } from "@/features/organizations/lib/organization-actions";
import { FormField } from "@/components/layout/form-field";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { gymFormSchema, isGymEmail, type GymFormValues } from "@/features/gym-setup";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { organizationPath } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { createOrganization } from "@/features/organizations/api/organizations.fetchers";

const schema = gymFormSchema.extend({
  ownerEmail: z.string().refine(isGymEmail, "Enter an email like name@example.com"),
});

type CreateValues = GymFormValues & { ownerEmail: string };

export function OrganizationCreateForm() {
  const router = useRouter();
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);
  const form = useForm<CreateValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      ownerEmail: "",
      gymName: "",
      address: "",
      contact: "",
      timing: "",
      contactEmail: "",
      description: "",
      mapsUrl: "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const created = await createOrganization(toCreateOrganizationBody(values));
      toast.add({
        title: "Organization created",
        description: "The owner still uploads the logo and completes setup before the gym can be activated.",
        type: "success",
      });
      router.push(organizationPath(created.id));
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  if (user.isPending) {
    return <LoadingBlock />;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }

  return (
    <>
      <PageHeader
        title="Create organization"
        description="The owner account must already exist. This does not create a user or a second gym for an owner who already has one."
      />
      <form onSubmit={onSubmit} className="max-w-2xl space-y-5" noValidate>
        {errors.root ? (
          <p className="text-sm text-destructive" role="alert">
            {errors.root.message}
          </p>
        ) : null}
        <FormField
          id="owner-email"
          label="Owner email"
          type="email"
          autoComplete="off"
          error={errors.ownerEmail?.message}
          {...form.register("ownerEmail")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="gym-name" label="Gym name" autoComplete="off" error={errors.gymName?.message} {...form.register("gymName")} />
          <FormField id="gym-contact" label="Contact" autoComplete="off" error={errors.contact?.message} {...form.register("contact")} />
          <FormField id="gym-timing" label="Opening hours" autoComplete="off" error={errors.timing?.message} {...form.register("timing")} />
          <FormField
            id="gym-email"
            label="Contact email"
            type="email"
            autoComplete="off"
            error={errors.contactEmail?.message}
            {...form.register("contactEmail")}
          />
          <div className="sm:col-span-2">
            <FormField id="gym-address" label="Address" autoComplete="off" error={errors.address?.message} {...form.register("address")} />
          </div>
          <div className="sm:col-span-2">
            <FormField
              id="gym-maps"
              label="Map link"
              type="url"
              autoComplete="off"
              placeholder="https://"
              error={errors.mapsUrl?.message}
              {...form.register("mapsUrl")}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="gym-description">Description</Label>
            <Textarea id="gym-description" aria-invalid={errors.description ? true : undefined} {...form.register("description")} />
            {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
          </div>
        </div>
        <Button type="submit" className="h-9" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Creating" : "Create organization"}
        </Button>
      </form>
    </>
  );
}
