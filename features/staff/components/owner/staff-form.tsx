"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { profilePatch } from "@/features/staff/components/owner/staff-management-form";
import {
  ROLE_TEMPLATE_NAMES,
  STAFF_TITLES,
  createStaffSchema,
  editStaffSchema,
  staffEditPlan,
  staffTitleLabel,
  toCreateRequest,
  type CreateStaffValues,
  type EditStaffValues,
} from "@/features/staff/schemas/staff-form-schema";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/client";
import type { CreateStaffRequest, RoleTemplate, StaffMember, StaffProfilePatch, UpdateStaffRequest } from "@/features/staff/types/staff";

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
  contact = null,
  templates = [],
  onCreate,
  onSave,
  onCancel,
}: {
  mode: "create" | "edit";
  staff: StaffMember | null;
  /** Phone and bio. Null when the profile could not be loaded. */
  contact?: { phone: string | null; bio: string | null } | null;
  templates?: readonly RoleTemplate[];
  onCreate: (body: CreateStaffRequest) => Promise<void>;
  onSave?: (input: { accounts: UpdateStaffRequest[]; contact: StaffProfilePatch | null }) => Promise<void>;
  onCancel: () => void;
}) {
  if (mode === "edit" && staff && onSave) {
    return (
      <EditStaffForm
        staff={staff}
        contact={contact}
        templates={templates}
        onSave={onSave}
        onCancel={onCancel}
      />
    );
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
  contact,
  templates,
  onSave,
  onCancel,
}: {
  staff: StaffMember;
  contact: { phone: string | null; bio: string | null } | null;
  templates: readonly RoleTemplate[];
  onSave: (input: { accounts: UpdateStaffRequest[]; contact: StaffProfilePatch | null }) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<EditStaffValues>({
    resolver: zodResolver(editStaffSchema),
    defaultValues: staffEditValues(staff),
  });
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [bio, setBio] = useState(contact?.bio ?? "");
  const [pending, setPending] = useState(false);
  const values = useWatch({ control: form.control });
  const errors = form.formState.errors;
  const draft: EditStaffValues = {
    fullName: values.fullName ?? "",
    title: values.title ?? staff.title,
    template: values.template ?? staff.template,
    view: values.view ?? staff.view,
    create: values.create ?? staff.create,
    manage: values.manage ?? staff.manage,
    password: values.password ?? "",
  };
  const selectedTemplate = templates.find((template) => template.name === draft.template) ?? null;
  const accountPlan = staffEditPlan(staff, draft, selectedTemplate);
  const contactChanged = contact !== null && (phone !== (contact.phone ?? "") || bio !== (contact.bio ?? ""));
  const unchanged = "accounts" in accountPlan && accountPlan.accounts.length === 0 && !contactChanged;

  function applyTemplate(name: string) {
    if (name !== "Owner" && name !== "Manager" && name !== "Staff") {
      return;
    }
    form.setValue("template", name, { shouldDirty: true });
    const template = templates.find((item) => item.name === name);
    if (!template) {
      return;
    }
    form.setValue("view", template.view);
    form.setValue("create", template.create);
    form.setValue("manage", template.manage);
  }

  async function save() {
    const valid = await form.trigger(["fullName", "title", "template"]);
    if (!valid || "error" in accountPlan) {
      if ("error" in accountPlan) {
        form.setError("password", { message: accountPlan.error });
      }
      return;
    }
    let nextContact: StaffProfilePatch | null = null;
    if (contactChanged && contact) {
      const parsed = profilePatch(contact, { phone, bio });
      if ("error" in parsed) {
        form.setError("root", { message: parsed.error });
        return;
      }
      nextContact = parsed;
    }
    if (accountPlan.accounts.length === 0 && !nextContact) {
      return;
    }
    setPending(true);
    form.clearErrors("root");
    try {
      await onSave({ accounts: accountPlan.accounts, contact: nextContact });
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <section className="flex flex-col gap-4">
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
        {contact ? (
          <>
            <FormField
              id="staff-edit-phone"
              label="Phone"
              autoComplete="tel"
              maxLength={40}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <div className="space-y-2">
              <Label htmlFor="staff-edit-bio">Bio</Label>
              <Textarea id="staff-edit-bio" value={bio} maxLength={500} onChange={(event) => setBio(event.target.value)} />
              <p className="text-xs text-muted-foreground">Clear a field and save to remove it.</p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Phone and bio could not be loaded. The rest can still be saved.</p>
        )}
      </section>
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <h2 className="text-sm font-medium">Access</h2>
        <p className="text-sm text-muted-foreground">
          Choosing a template fills the switches. Change a switch if this person should differ from the template.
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
              onChange={applyTemplate}
            />
          )}
        />
        <div className="flex flex-wrap gap-6">
          <FlagField control={form.control} name="view" label="View" disabled={pending} />
          <FlagField control={form.control} name="create" label="Create" disabled={pending} />
          <FlagField control={form.control} name="manage" label="Manage" disabled={pending} />
        </div>
      </section>
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <h2 className="text-sm font-medium">Password</h2>
        <p className="text-sm text-muted-foreground">Leave this blank to keep the current password.</p>
        <FormField
          id="staff-edit-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
      </section>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={pending || unchanged} onClick={() => void save()}>
          {pending ? "Saving" : "Save"}
        </Button>
      </div>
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
