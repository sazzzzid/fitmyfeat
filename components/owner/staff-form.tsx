"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ROLE_TEMPLATE_NAMES,
  STAFF_TITLES,
  createStaffSchema,
  editStaffSchema,
  staffPasswordSchema,
  staffTitleLabel,
  toCreateRequest,
  toDetailsPatch,
  toFlagsPatch,
  toPasswordPatch,
  toTemplatePatch,
  type CreateStaffValues,
  type EditStaffValues,
} from "@/components/owner/staff-form-schema";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/client";
import type { CreateStaffRequest, StaffMember, UpdateStaffRequest } from "@/types/staff";

const TITLE_ITEMS = STAFF_TITLES.map((title) => ({ value: title, label: staffTitleLabel(title) }));
const TEMPLATE_ITEMS = ROLE_TEMPLATE_NAMES.map((name) => ({ value: name, label: name }));

const EMPTY_CREATE: CreateStaffValues = {
  email: "",
  password: "",
  fullName: "",
  title: "trainer",
  template: "Staff",
};

export function staffEditValues(staff: StaffMember): EditStaffValues {
  return {
    fullName: staff.fullName,
    title: staff.title,
    template: staff.template,
    view: staff.view,
    create: staff.create,
    manage: staff.manage,
    password: "",
  };
}

export function StaffForm({
  mode,
  staff,
  onCreate,
  onPatch,
  onCancel,
}: {
  mode: "create" | "edit";
  staff: StaffMember | null;
  onCreate: (body: CreateStaffRequest) => Promise<void>;
  onPatch: (body: UpdateStaffRequest, kind: "details" | "template" | "flags" | "password") => Promise<void>;
  onCancel: () => void;
}) {
  if (mode === "edit" && staff) {
    return <EditStaffForm staff={staff} onPatch={onPatch} onCancel={onCancel} />;
  }
  return <CreateStaffForm onCreate={onCreate} onCancel={onCancel} />;
}

function CreateStaffForm({
  onCreate,
  onCancel,
}: {
  onCreate: (body: CreateStaffRequest) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: EMPTY_CREATE,
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await onCreate(toCreateRequest(values));
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <FormField
        id="staff-email"
        label="Email"
        type="email"
        autoComplete="off"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <FormField
        id="staff-password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <p className="text-sm text-muted-foreground">Give this password to them. FitMyFeat does not email it.</p>
      <FormField
        id="staff-name"
        label="Full name"
        autoComplete="name"
        error={errors.fullName?.message}
        {...form.register("fullName")}
      />
      <Controller
        control={form.control}
        name="title"
        render={({ field, fieldState }) => (
          <ChoiceField
            id="staff-title"
            label="Title"
            value={field.value}
            items={TITLE_ITEMS}
            error={fieldState.error?.message}
            onChange={(title) => field.onChange(title)}
          />
        )}
      />
      <Controller
        control={form.control}
        name="template"
        render={({ field, fieldState }) => (
          <ChoiceField
            id="staff-template"
            label="Template"
            value={field.value}
            items={TEMPLATE_ITEMS}
            error={fieldState.error?.message}
            onChange={(template) => field.onChange(template)}
          />
        )}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-9" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Adding" : "Add staff"}
        </Button>
      </div>
    </form>
  );
}

function EditStaffForm({
  staff,
  onPatch,
  onCancel,
}: {
  staff: StaffMember;
  onPatch: (body: UpdateStaffRequest, kind: "details" | "template" | "flags" | "password") => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<EditStaffValues>({
    resolver: zodResolver(editStaffSchema),
    defaultValues: staffEditValues(staff),
  });
  const [pending, setPending] = useState<"details" | "template" | "flags" | "password" | null>(null);
  const values = useWatch({ control: form.control });
  const errors = form.formState.errors;
  const details = toDetailsPatch(
    { fullName: values.fullName ?? "", title: values.title ?? staff.title },
    staff,
  );
  const flags = toFlagsPatch(
    {
      view: values.view ?? staff.view,
      create: values.create ?? staff.create,
      manage: values.manage ?? staff.manage,
    },
    staff,
  );

  async function run(
    kind: "details" | "template" | "flags" | "password",
    body: UpdateStaffRequest | null,
  ) {
    if (!body) {
      return;
    }
    setPending(kind);
    form.clearErrors("root");
    try {
      await onPatch(body, kind);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <section className="space-y-4">
        <h2 className="text-sm font-medium">Details</h2>
        <FormField
          id="staff-edit-name"
          label="Full name"
          autoComplete="name"
          error={errors.fullName?.message}
          {...form.register("fullName")}
        />
        <Controller
          control={form.control}
          name="title"
          render={({ field, fieldState }) => (
            <ChoiceField
              id="staff-edit-title"
              label="Title"
              value={field.value}
              items={TITLE_ITEMS}
              error={fieldState.error?.message}
              onChange={(title) => field.onChange(title)}
            />
          )}
        />
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-9"
            disabled={details === null || pending !== null}
            onClick={() => {
              void form.trigger(["fullName", "title"]).then((valid) => {
                if (valid) {
                  void run("details", toDetailsPatch(form.getValues(), staff));
                }
              });
            }}
          >
            {pending === "details" ? "Saving" : "Save details"}
          </Button>
        </div>
      </section>
      <section className="space-y-4 border-t border-border pt-5">
        <h2 className="text-sm font-medium">Template</h2>
        <p className="text-sm text-muted-foreground">
          This replaces their view, create, and manage flags with the template&apos;s current flags.
        </p>
        <Controller
          control={form.control}
          name="template"
          render={({ field, fieldState }) => (
            <ChoiceField
              id="staff-edit-template"
              label="Template"
              value={field.value}
              items={TEMPLATE_ITEMS}
              error={fieldState.error?.message}
              onChange={(template) => field.onChange(template)}
            />
          )}
        />
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-9"
            disabled={pending !== null}
            onClick={() => {
              void form.trigger("template").then((valid) => {
                if (valid) {
                  void run("template", toTemplatePatch(form.getValues("template")));
                }
              });
            }}
          >
            {pending === "template" ? "Applying" : "Apply template"}
          </Button>
        </div>
      </section>
      <section className="space-y-4 border-t border-border pt-5">
        <h2 className="text-sm font-medium">Access</h2>
        <div className="flex flex-wrap gap-6">
          <FlagField control={form.control} name="view" label="View" disabled={pending !== null} />
          <FlagField control={form.control} name="create" label="Create" disabled={pending !== null} />
          <FlagField control={form.control} name="manage" label="Manage" disabled={pending !== null} />
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-9"
            disabled={flags === null || pending !== null}
            onClick={() => void run("flags", toFlagsPatch(form.getValues(), staff))}
          >
            {pending === "flags" ? "Saving" : "Save access"}
          </Button>
        </div>
      </section>
      <section className="space-y-4 border-t border-border pt-5">
        <h2 className="text-sm font-medium">Password</h2>
        <p className="text-sm text-muted-foreground">Give them the new password. It is not shown again.</p>
        <FormField
          id="staff-edit-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            className="h-9"
            disabled={pending !== null}
            onClick={() => {
              const password = form.getValues("password");
              const parsed = staffPasswordSchema.safeParse(password);
              if (!parsed.success) {
                form.setError("password", { message: parsed.error.issues[0]?.message ?? "Password is required" });
                return;
              }
              form.clearErrors("password");
              void run("password", toPasswordPatch(parsed.data));
            }}
          >
            {pending === "password" ? "Saving" : "Set password"}
          </Button>
        </div>
      </section>
    </div>
  );
}

function FlagField({
  control,
  name,
  label,
  disabled,
}: {
  control: ReturnType<typeof useForm<EditStaffValues>>["control"];
  name: "view" | "create" | "manage";
  label: string;
  disabled: boolean;
}) {
  const id = `staff-flag-${name}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Label htmlFor={id} className="font-normal">
          <Switch
            id={id}
            checked={field.value}
            disabled={disabled}
            onCheckedChange={(checked) => field.onChange(checked)}
          />
          {label}
        </Label>
      )}
    />
  );
}

function ChoiceField({
  id,
  label,
  value,
  items,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  items: { value: string; label: string }[];
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label id={`${id}-label`}>{label}</Label>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") {
            onChange(next);
          }
        }}
      >
        <SelectTrigger id={id} className="h-9 w-full" aria-labelledby={`${id}-label`} aria-invalid={error ? true : undefined}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
